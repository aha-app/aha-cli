const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  mkdir,
  readFile,
  readdir,
  unlink,
  writeFile,
} = require('node:fs/promises');
const { join } = require('node:path');
const { setup, run } = require('./helpers.cjs');

test('space-separated create assigns a standalone to-do to the current user', async t => {
  const { dir, requests } = await setup(t);
  const result = await run(dir, [
    'todo',
    'create',
    '-t',
    'Review notes',
    '-b',
    'A < B & C\nNext line',
    '--due',
    '2028-02-29',
    '-s',
    'local',
  ]);
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /https:\/\/example.test\/tasks\/99/);
  assert.deepEqual(requests, [
    {
      method: 'GET',
      url: '/api/v1/me',
      auth: 'Bearer test-key',
      body: undefined,
    },
    {
      method: 'POST',
      url: '/api/v3/tasks',
      auth: 'Bearer test-key',
      body: {
        record: {
          name: 'Review notes',
          description: '<p>A &lt; B &amp; C<br>Next line</p>',
          assigned_to: [{ id: '1234567890123456789', type: 'user' }],
          due_date: '2028-02-29',
        },
      },
    },
  ]);
});

test('colon-separated create supports a minimal to-do', async t => {
  const { dir, requests } = await setup(t);
  const result = await run(dir, ['todo:create', '--title=Review notes']);
  assert.equal(result.code, 0, result.stderr);
  assert.deepEqual(requests[1].body.record, {
    name: 'Review notes',
    description: '<p></p>',
    assigned_to: [{ id: '1234567890123456789', type: 'user' }],
  });
});

test('top-level help groups each topic once and works without credentials', async t => {
  const { dir, requests } = await setup(t);
  const overview = await run(dir, []);
  assert.equal(overview.code, 0, overview.stderr);
  assert.equal(overview.stderr, '');
  const { stdout } = overview;
  assert.match(stdout, /aha <topic> <action> \[flags\]/);
  assert.deepEqual(stdout.match(/^[A-Z ]+$/gm), [
    'USAGE',
    'PLANS',
    'WORK',
    'SETUP',
    'FLAGS',
    'EXAMPLES',
    'LEARN MORE',
  ]);
  assert.match(stdout, /PLANS\n  release .+\n  epic /);
  assert.match(stdout, /WORK\n  feature .+\n  requirement .+\n  todo /);
  assert.match(stdout, /SETUP\n  auth .+\n  extension /);
  assert.match(stdout, /EXAMPLES\n  \$ aha todo list/);
  assert.match(stdout, /aha feature --help/);
  assert.match(stdout, /aha feature list --help/);
  assert.doesNotMatch(stdout, /\x1b|^COMMANDS$|API v3|cursor pages/m);

  const topics = [...stdout.matchAll(/^  ([a-z-]+)( {2,})\S/gm)];
  const entries = await readdir(join(__dirname, '../src/commands'), {
    withFileTypes: true,
  });
  const expected = entries
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name);
  assert.deepEqual(topics.map(match => match[1]).sort(), expected.sort());
  assert.equal(new Set(topics.map(match => match[0].length)).size, 1);

  await unlink(join(dir, '.netrc'));
  for (const args of [[], ['help'], ['-h'], ['--help']]) {
    assert.deepEqual(await run(dir, args), overview);
  }
  assert.equal(requests.length, 0);
});

test('topic help lists actions and leads to the same flags through both aliases', async t => {
  const { dir, requests } = await setup(t);
  const todo = await run(dir, ['todo']);
  assert.equal(todo.code, 0, todo.stderr);
  assert.deepEqual(await run(dir, ['todo', '--help']), todo);
  assert.match(todo.stdout, /aha todo <action> \[flags\]/);
  assert.match(todo.stdout, /\$ aha todo list --state completed/);
  assert.match(todo.stdout, /aha todo <action> --help/);

  for (const topic of ['todo', 'feature']) {
    const help = topic === 'todo' ? todo : await run(dir, [topic, '--help']);
    assert.equal(help.code, 0, help.stderr);
    const actions = [...help.stdout.matchAll(/^  ([a-z-]+) {2,}/gm)];
    const files = await readdir(join(__dirname, '../src/commands', topic));
    assert.deepEqual(
      actions.map(match => match[1] + '.ts').sort(),
      files.filter(file => file.endsWith('.ts')).sort()
    );
  }

  const list = await run(dir, ['feature', 'list', '--help']);
  assert.equal(list.code, 0, list.stderr);
  assert.match(list.stdout, /aha feature list \[flags\]/);
  assert.match(list.stdout, /--workspace=<value>/);
  assert.match(list.stdout, /--json/);
  assert.deepEqual(await run(dir, ['feature:list', '--help']), list);
  assert.equal(requests.length, 0);
});

test('long help labels and wrapped descriptions share one column at 80 columns', () => {
  const { formatHelpRows } = require('../lib/lib/help');
  const rows = formatHelpRows(
    [
      ['todo', 'Manage your to-dos'],
      [
        'custom-field-option',
        'Manage the available choices for a field used across multiple workspaces',
      ],
    ],
    undefined,
    80
  );
  const [short, long, continuation] = rows.split('\n');
  const column = short.indexOf('Manage');
  assert.equal(column, '  custom-field-option  '.length);
  assert.equal(long.indexOf('Manage'), column);
  assert.equal(continuation.search(/\S/), column);
  assert.ok(rows.split('\n').every(line => line.length <= 80));
});

test('existing auth and extension commands support both formats and identical help', async t => {
  const { dir, requests } = await setup(t);
  assert.equal((await run(dir, ['auth', 'check'])).code, 0);
  assert.equal((await run(dir, ['auth:check'])).code, 0);
  const spaced = await run(dir, ['extension', 'build', '--help']);
  const colon = await run(dir, ['extension:build', '--help']);
  assert.equal(spaced.code, 0);
  assert.equal(colon.code, 0);
  assert.equal(spaced.stdout, colon.stdout);
  assert.match(spaced.stdout, /aha extension build/);
  assert.equal(requests.length, 2);
});

test('invalid input fails before any API requests', async t => {
  const { dir, requests } = await setup(t);
  assert.match(
    (await run(dir, ['todo', 'create'])).stderr,
    /title is required/
  );
  assert.match(
    (await run(dir, ['todo', 'create', '-t', '   '])).stderr,
    /title is required/
  );
  assert.match(
    (await run(dir, ['todo', 'create', '-t', 'x', '--due', '2026-02-29']))
      .stderr,
    /valid date/
  );
  assert.match(
    (await run(dir, ['todo', 'create', '-t', 'x', '--due', 'tomorrow'])).stderr,
    /valid date/
  );
  assert.match(
    (await run(dir, ['todo', 'create', '-t', 'x', '--typo', 'value'])).stderr,
    /Unexpected arguments/
  );
  assert.match(
    (await run(dir, ['todo', 'create', '--title', '--due', '2026-11-01']))
      .stderr,
    /requires a value/
  );
  assert.equal(requests.length, 0);
});

test('a failed current-user lookup never creates a to-do', async t => {
  const { dir, requests } = await setup(t, () => ({
    status: 401,
    error: 'Unauthorized',
  }));
  const result = await run(dir, ['todo', 'create', '-t', 'Review notes']);
  assert.equal(result.code, 1);
  assert.match(result.stderr, /HTTP 401/);
  assert.equal(requests.length, 1);
});

test('missing current-user identity never creates an unassigned to-do', async t => {
  const { dir, requests } = await setup(t, () => ({ user: {} }));
  const result = await run(dir, ['todo', 'create', '-t', 'Review notes']);
  assert.equal(result.code, 1);
  assert.match(result.stderr, /Could not determine/);
  assert.equal(requests.length, 1);
});

test('create failures return an error without success output or a retry', async t => {
  const { dir, requests } = await setup(t, req =>
    req.url === '/api/v1/me'
      ? { user: { id: '123' } }
      : { status: 422, error: 'Validation failed' }
  );
  const result = await run(dir, ['todo', 'create', '-t', 'Review notes']);
  assert.equal(result.code, 1);
  assert.match(result.stderr, /HTTP 422/);
  assert.doesNotMatch(result.stdout, /Created/);
  assert.equal(requests.length, 2);
});

test('auth list shows saved aliases offline with a usable example', async t => {
  const { dir, requests } = await setup(t);
  const file = join(dir, '.netrc');
  const contents = await readFile(file, 'utf8');
  const origin = contents.match(/url (\S+)/)[1];
  const result = await run(dir, ['auth', 'list']);
  assert.equal(result.code, 0, result.stderr);
  assert.equal(result.stderr, '');
  const [header, row, ...footer] = result.stdout.trimEnd().split('\n');
  assert.deepEqual(header.split(/ +/), ['ALIAS', 'URL', 'EMAIL']);
  assert.deepEqual(row.split(/ +/), ['local', origin, '-']);
  assert.equal(row.indexOf(origin), header.indexOf('URL'));
  assert.deepEqual(footer, [
    '',
    'Use -s <alias> to select an account.',
    '  $ aha todo list -s local',
    '',
    'Set a default account for this shell.',
    '  $ export AHA_SUBDOMAIN=local',
  ]);
  assert.deepEqual(await run(dir, ['auth:list']), result);
  assert.match((await run(dir, ['auth'])).stdout, /^  list +List saved/m);
  assert.equal(await readFile(file, 'utf8'), contents);
  assert.equal(requests.length, 0);
});

test('auth list exposes only alias, instance origin and email in both formats', async t => {
  const { dir, requests } = await setup(t);
  const file = join(dir, '.netrc');
  const contents = `machine zed
  type aha
  token hidden-token
  email pat@example.test
  url https://hidden-user:hidden-pass@host.test:3080/hidden-path?hidden-query#hidden-fragment
machine hidden-other
  login hidden-login
  password hidden-password
machine acme
  type aha
  token hidden-key
  password hidden-pass
  email pat@example.test
  url https://host.test:3080
machine broken
  type aha
  url https://hidden-invalid:bad-port
machine unsafe
  type aha
  url file:///hidden-file
`;
  await writeFile(file, contents);
  const table = await run(dir, ['auth', 'list']);
  const json = await run(dir, ['auth:list', '--json']);
  for (const result of [table, json]) {
    assert.equal(result.code, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.doesNotMatch(result.stdout, /hidden/);
  }
  const url = 'https://host.test:3080';
  const email = 'pat@example.test';
  assert.deepEqual(JSON.parse(json.stdout), [
    { alias: 'acme', url, email },
    { alias: 'broken', url: null, email: null },
    { alias: 'unsafe', url: null, email: null },
    { alias: 'zed', url, email },
  ]);
  assert.deepEqual(
    table.stdout
      .split('\n')
      .slice(1, 5)
      .map(row => row.split(/ +/)),
    [
      ['acme', url, email],
      ['broken', '-', '-'],
      ['unsafe', '-', '-'],
      ['zed', url, email],
    ]
  );
  assert.match(table.stdout, /^  \$ aha todo list -s acme$/m);
  assert.match(table.stdout, /  \$ export AHA_SUBDOMAIN=acme\n$/);
  assert.equal(await readFile(file, 'utf8'), contents);
  assert.equal(requests.length, 0);
});

test('auth list marks the environment default only in the human table', async t => {
  const { dir, requests } = await setup(t);
  const file = join(dir, '.netrc');
  const contents =
    (await readFile(file, 'utf8')) +
    'machine acme\n  type aha\n  token other-key\n  url https://acme.example.test\n';
  await writeFile(file, contents);
  const options = { subdomain: 'local' };
  const table = await run(dir, ['auth', 'list'], options);
  assert.equal(table.code, 0, table.stderr);
  assert.match(table.stdout, /^acme +https:\/\/acme\.example\.test/m);
  assert.match(table.stdout, /^local \* +http:\/\/127\.0\.0\.1:/m);
  assert.deepEqual(table.stdout.trimEnd().split('\n').slice(3), [
    '',
    '* Default account (AHA_SUBDOMAIN)',
    '',
    'Override the default for one command.',
    '  $ aha todo list -s acme',
    '',
    'Clear the default account.',
    '  $ unset AHA_SUBDOMAIN',
  ]);
  const first = await run(dir, ['auth', 'list'], { subdomain: 'acme' });
  assert.match(first.stdout, /^  \$ aha todo list -s local$/m);
  const args = ['auth:list', '--json'];
  const json = await run(dir, args, options);
  assert.deepEqual(json, await run(dir, args));
  assert.deepEqual(
    JSON.parse(json.stdout).map(row => row.alias),
    ['acme', 'local']
  );
  const unknown = await run(dir, ['auth', 'list'], { subdomain: 'missing' });
  assert.deepEqual(unknown, await run(dir, ['auth', 'list']));
  assert.equal(await readFile(file, 'utf8'), contents);
  assert.equal(requests.length, 0);
});

test('auth list quotes shell examples and avoids suggesting a redundant override', async t => {
  const { dir } = await setup(t);
  await writeFile(join(dir, '.netrc'), 'machine qa$team\n  type aha\n');
  const table = await run(dir, ['auth', 'list']);
  assert.match(table.stdout, /^  \$ aha todo list -s 'qa\$team'$/m);
  assert.match(table.stdout, /^  \$ export AHA_SUBDOMAIN='qa\$team'$/m);
  const selected = await run(dir, ['auth', 'list'], { subdomain: 'qa$team' });
  assert.doesNotMatch(selected.stdout, /Override|export/);
  assert.match(selected.stdout, /^  \$ unset AHA_SUBDOMAIN$/m);
});

test('saved-account commands use AHA_SUBDOMAIN unless a flag overrides it', async t => {
  const { dir, requests } = await setup(t);
  const file = join(dir, '.netrc');
  const local = await readFile(file, 'utf8');
  const other = local
    .replace('machine local', 'machine other')
    .replace('test-key', 'other-key');
  await writeFile(file, local + other);
  const options = { subdomain: 'other' };
  for (const [args, token] of [
    [['auth', 'check'], 'other-key'],
    [['feature', 'view', 'CLI-12', '--json'], 'other-key'],
    [['auth:check', '-s', 'local'], 'test-key'],
    [['feature:view', 'CLI-12', '--subdomain=local'], 'test-key'],
  ]) {
    const result = await run(dir, args, options);
    assert.equal(result.code, 0, result.stderr);
    assert.equal(requests.at(-1).auth, 'Bearer ' + token);
  }
  assert.equal(requests.length, 4);
  const empty = await run(dir, ['auth', 'check'], { subdomain: '' });
  assert.equal(empty.code, 1);
  assert.match(empty.stderr, /Multiple Aha! accounts/);
  assert.equal(requests.length, 4);
});

test('unknown defaults never fall back to the only account or unrelated credentials', async t => {
  const { dir, requests } = await setup(t);
  const file = join(dir, '.netrc');
  const local = await readFile(file, 'utf8');
  await writeFile(
    file,
    local +
      local
        .replace('machine local', 'machine unrelated')
        .replace('type aha', 'type other')
  );
  for (const subdomain of ['missing', 'unrelated']) {
    const result = await run(dir, ['todo', 'list', '--json'], { subdomain });
    assert.equal(result.code, 1);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /aha auth list/);
    assert.match(result.stderr, /unset AHA_SUBDOMAIN/);
  }
  assert.equal(requests.length, 0);
  const override = await run(dir, ['auth', 'check', '-s', 'local'], {
    subdomain: 'missing',
  });
  assert.equal(override.code, 0, override.stderr);
  assert.equal(requests.length, 1);
});

test('auth list handles missing or unrelated credentials and reports read errors', async t => {
  const { dir, requests } = await setup(t);
  const file = join(dir, '.netrc');
  await writeFile(file, 'machine unrelated login other password hidden\n');
  for (const missing of [false, true]) {
    if (missing) await unlink(file);
    assert.deepEqual(await run(dir, ['auth', 'list']), {
      code: 0,
      stdout: 'No saved Aha! accounts. Run aha auth login to add one.\n',
      stderr: '',
    });
    assert.deepEqual(await run(dir, ['auth', 'list', '--json']), {
      code: 0,
      stdout: '[]\n',
      stderr: '',
    });
  }
  await mkdir(file);
  const error = await run(dir, ['auth', 'list', '--json']);
  assert.equal(error.code, 1);
  assert.equal(error.stdout, '');
  assert.match(error.stderr, /Could not read the Aha! credential file/);
  assert.equal(requests.length, 0);
});

test('API key login ignores AHA_SUBDOMAIN and saves credentials without printing the key', async t => {
  const { dir } = await setup(t);
  const result = await run(
    dir,
    [
      'auth',
      'login',
      '--with-token',
      '--url',
      'https://new-account.ahalocalhost.com:3080/',
    ],
    {
      subdomain: 'local',
      input: 'secret-test-key\n',
      response: { body: { user: { email: 'me@example.test' } } },
    }
  );
  assert.equal(result.code, 0, result.stderr);
  assert.match(
    result.stdout,
    /Logged in to https:\/\/new-account.ahalocalhost.com:3080/
  );
  assert.doesNotMatch(result.stdout + result.stderr, /secret-test-key/);
  const saved = await readFile(join(dir, '.netrc'), 'utf8');
  assert.match(saved, /machine new-account\s/);
  assert.match(saved, /machine local\s+type aha\s+token test-key/);
  assert.match(saved, /token secret-test-key/);
  assert.match(saved, /url https:\/\/new-account.ahalocalhost.com:3080/);
});

test('API key login preserves credentials when a default or explicit alias belongs to another origin', async t => {
  const { dir } = await setup(t);
  const authenticate = (url, flags = []) =>
    run(dir, ['auth:login', '--with-token', '--url', url, ...flags], {
      input: 'new-test-key',
      response: { body: { user: { email: 'me@example.test' } } },
    });
  const first = await authenticate('https://acme.aha.io');
  assert.equal(first.code, 0, first.stderr);
  const before = await readFile(join(dir, '.netrc'), 'utf8');
  for (const [url, flags] of [
    ['https://acme.ahalocalhost.com:3080', []],
    ['https://acme.aha.io:3080', []],
    ['https://acme.ahalocalhost.com:3080', ['--subdomain', 'acme']],
  ]) {
    const result = await authenticate(url, flags);
    assert.equal(result.code, 1);
    assert.match(result.stderr, /Use --subdomain with a different alias/);
    assert.doesNotMatch(result.stdout + result.stderr, /new-test-key/);
    assert.equal(await readFile(join(dir, '.netrc'), 'utf8'), before);
  }
  const separate = await authenticate('https://acme.ahalocalhost.com:3080', [
    '--subdomain',
    'acme-local',
  ]);
  assert.equal(separate.code, 0, separate.stderr);
  const saved = await readFile(join(dir, '.netrc'), 'utf8');
  assert.match(saved, /machine acme\s/);
  assert.match(saved, /url https:\/\/acme\.aha\.io/);
  assert.match(saved, /machine acme-local\s/);
  assert.match(saved, /url https:\/\/acme\.ahalocalhost\.com:3080/);
});

test('API key login can refresh credentials for the same normalized origin', async t => {
  const { dir } = await setup(t);
  for (const [url, token] of [
    ['https://acme.aha.io', 'old-test-key'],
    ['https://ACME.aha.io:443/', 'replacement-test-key'],
  ]) {
    const result = await run(
      dir,
      ['auth:login', '--with-token', '--url', url],
      {
        input: token,
        response: { body: { user: { email: 'me@example.test' } } },
      }
    );
    assert.equal(result.code, 0, result.stderr);
  }
  const saved = await readFile(join(dir, '.netrc'), 'utf8');
  assert.match(saved, /token replacement-test-key/);
  assert.doesNotMatch(saved, /old-test-key/);
  assert.equal((saved.match(/machine acme\s/g) || []).length, 1);
});

test('API key login leaves credentials unchanged when authentication fails', async t => {
  const { dir } = await setup(t);
  const before = await readFile(join(dir, '.netrc'), 'utf8');
  const result = await run(
    dir,
    ['auth:login', '--with-token', '--url', 'https://local.aha.io'],
    {
      input: 'bad-test-key',
      response: { status: 401, body: { error: 'Unauthorized' } },
    }
  );
  assert.equal(result.code, 1);
  assert.equal(await readFile(join(dir, '.netrc'), 'utf8'), before);
});

test('API key login rejects missing keys and unsafe or ambiguous URLs', async t => {
  const { dir } = await setup(t);
  assert.match(
    (await run(dir, ['auth', 'login', '--with-token'])).stderr,
    /requires --url/
  );
  assert.match(
    (
      await run(
        dir,
        ['auth', 'login', '--with-token', '--url', 'http://local.aha.io'],
        { input: 'key' }
      )
    ).stderr,
    /HTTPS instance URL/
  );
  assert.match(
    (
      await run(
        dir,
        ['auth', 'login', '--with-token', '--url', 'https://local.aha.io/path'],
        { input: 'key' }
      )
    ).stderr,
    /HTTPS instance URL/
  );
  assert.match(
    (
      await run(dir, [
        'auth',
        'login',
        '--with-token',
        '--url',
        'https://local.aha.io',
      ])
    ).stderr,
    /single API key/
  );
  assert.match(
    (await run(dir, ['auth', 'login', '--url', 'https://local.aha.io'])).stderr,
    /requires --with-token/
  );
});

test('list uses v3 assignee filters and follows opaque cursors through every page', async t => {
  const { dir, requests } = await setup(t, req => {
    if (req.url === '/api/v1/me') return { user: { id: '111' } };
    const url = new URL(req.url, 'http://localhost');
    assert.equal(url.pathname, '/api/v3/tasks');
    assert.equal(
      url.searchParams.get('fields'),
      'id,reference_num,name,due_date,assigned_to'
    );
    assert.equal(url.searchParams.get('filter.eq[type]'), 'task');
    assert.equal(url.searchParams.get('filter.eq[assigned_to.id]'), '111');
    assert.equal(url.searchParams.get('filter.eq[assigned_to.type]'), 'user');
    assert.equal(
      url.searchParams.get('filter.eq[assigned_to.status]'),
      'pending'
    );
    assert.equal(url.searchParams.get('per_page'), '100');
    const next = url.searchParams.get('after');
    if (next) assert.equal(next, 'opaque+cursor/=');
    return {
      records: next
        ? [
            {
              id: '456',
              name: 'Follow up\nwith team',
              due_date: null,
              assigned_to: {
                records: [{ id: '111', type: 'user', status: 'pending' }],
                has_more: false,
              },
            },
          ]
        : [
            {
              id: '123',
              reference_num: 'PERSONAL-TODO-1',
              name: 'Review notes',
              due_date: '2026-11-01',
              assigned_to: {
                records: [{ id: '111', type: 'user', status: 'pending' }],
                has_more: false,
              },
            },
          ],
      pagination: {
        has_more: !next,
        next_cursor: next ? null : 'opaque+cursor/=',
      },
    };
  });
  const result = await run(dir, ['todo', 'list', '-s', 'local']);
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /ID\s+DUE\s+STATE\s+TITLE/);
  assert.match(
    result.stdout,
    /PERSONAL-TODO-1\s+2026-11-01\s+pending\s+Review notes/
  );
  assert.match(result.stdout, /456\s+—\s+pending\s+Follow up with team/);
  assert.equal(requests.length, 3);
  assert.equal(requests[1].method, 'GET');
  assert.equal(requests[2].method, 'GET');
});

test('colon-separated list explains when there are no pending to-dos', async t => {
  const { dir, requests } = await setup(t, req =>
    req.url === '/api/v1/me'
      ? { user: { id: '111' } }
      : { records: [], pagination: { has_more: false, next_cursor: null } }
  );
  const result = await run(dir, ['todo:list']);
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /No pending to-dos/);
  assert.equal(requests.length, 2);
});

test('list fails without printing an incomplete list when a later page fails', async t => {
  const { dir } = await setup(t, req =>
    req.url === '/api/v1/me'
      ? { user: { id: '111' } }
      : !new URL(req.url, 'http://localhost').searchParams.has('after')
      ? {
          records: [
            {
              id: '123',
              name: 'Review notes',
              assigned_to: {
                records: [{ id: '111', type: 'user', status: 'pending' }],
                has_more: false,
              },
            },
          ],
          pagination: { has_more: true, next_cursor: 'next-page' },
        }
      : { status: 500, error: 'Server error' }
  );
  const result = await run(dir, ['todo', 'list']);
  assert.equal(result.code, 1);
  assert.match(result.stderr, /HTTP 500/);
  assert.equal(result.stdout, '');
});

test('complete accepts a reference and changes only the signed-in user assignment', async t => {
  const { dir, requests } = await setup(t, req =>
    req.url === '/api/v1/me'
      ? { user: { id: '111' } }
      : {
          record: {
            id: '123',
            name: 'Shared review',
            assigned_to: {
              records: [
                { id: '222', type: 'user', status: 'pending' },
                { id: '111', type: 'user', status: 'pending' },
              ],
              has_more: false,
            },
          },
        }
  );
  const result = await run(dir, [
    'todo',
    'complete',
    'PERSONAL-TODO-1',
    '-s',
    'local',
  ]);
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /Completed for you: Shared review/);
  assert.equal(
    requests[1].url,
    '/api/v3/tasks/PERSONAL-TODO-1?fields=id,name,assigned_to'
  );
  assert.deepEqual(requests[2], {
    method: 'PUT',
    url: '/api/v3/tasks/123',
    auth: 'Bearer test-key',
    body: {
      record: {
        assigned_to: [{ id: '111', type: 'user', status: 'completed' }],
      },
    },
  });
  assert.equal(requests.length, 3);
});

test('colon-separated complete accepts a numeric ID and skips an already completed assignment', async t => {
  const { dir, requests } = await setup(t, req =>
    req.url === '/api/v1/me'
      ? { user: { id: '111' } }
      : {
          record: {
            id: '123',
            name: 'Review notes',
            assigned_to: {
              records: [{ id: '111', type: 'user', status: 'completed' }],
              has_more: false,
            },
          },
        }
  );
  const result = await run(dir, ['todo:complete', '123']);
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /Already complete for you/);
  assert.equal(requests[1].url, '/api/v3/tasks/123?fields=id,name,assigned_to');
  assert.equal(requests.length, 2);
});

test('complete refuses to change a to-do assigned only to someone else', async t => {
  const { dir, requests } = await setup(t, req =>
    req.url === '/api/v1/me'
      ? { user: { id: '111' } }
      : {
          record: {
            id: '123',
            name: 'Other review',
            assigned_to: {
              records: [{ id: '222', type: 'user', status: 'pending' }],
              has_more: false,
            },
          },
        }
  );
  const result = await run(dir, ['todo', 'complete', '123']);
  assert.equal(result.code, 1);
  assert.match(result.stderr, /not assigned to you/);
  assert.equal(requests.length, 2);
});

test('complete fails without updating when the current user cannot be determined', async t => {
  const { dir, requests } = await setup(t, () => ({ user: {} }));
  const result = await run(dir, ['todo', 'complete', '123']);
  assert.equal(result.code, 1);
  assert.match(result.stderr, /Could not determine/);
  assert.equal(requests.length, 1);
});

test('completion errors return a failure without success output or retrying', async t => {
  const { dir, requests } = await setup(t, req =>
    req.url === '/api/v1/me'
      ? { user: { id: '111' } }
      : req.method === 'PUT'
      ? { status: 403, error: 'Forbidden' }
      : {
          record: {
            id: '123',
            name: 'Review notes',
            assigned_to: {
              records: [{ id: '111', type: 'user', status: 'pending' }],
              has_more: false,
            },
          },
        }
  );
  const result = await run(dir, ['todo', 'complete', '123']);
  assert.equal(result.code, 1);
  assert.match(result.stderr, /HTTP 403/);
  assert.doesNotMatch(result.stdout, /Completed/);
  assert.equal(requests.length, 3);
});

test('list and complete reject invalid arguments before loading the API', async t => {
  const { dir, requests } = await setup(t);
  assert.match(
    (await run(dir, ['todo', 'list', '--typo'])).stderr,
    /Unexpected arguments/
  );
  assert.match(
    (await run(dir, ['todo', 'complete'])).stderr,
    /Usage: aha todo complete/
  );
  assert.match(
    (await run(dir, ['todo', 'complete', '123', '456'])).stderr,
    /Usage: aha todo complete/
  );
  assert.match(
    (await run(dir, ['todo', 'complete', '../me'])).stderr,
    /Usage: aha todo complete/
  );
  assert.match(
    (await run(dir, ['todo', 'complete', '--typo'])).stderr,
    /Usage: aha todo complete/
  );
  assert.equal(requests.length, 0);
  const help = await run(dir, ['todo', 'complete', '--help']);
  assert.equal(help.code, 0);
  assert.match(help.stdout, /aha todo complete <id-or-reference> \[flags\]/);
});

test('reopen changes only my completed assignment back to pending', async t => {
  const { dir, requests } = await setup(t, req =>
    req.url === '/api/v1/me'
      ? { user: { id: '111' } }
      : {
          record: {
            id: '123',
            name: 'Shared review',
            assigned_to: {
              records: [
                { id: '222', type: 'user', status: 'completed' },
                { id: '111', type: 'user', status: 'completed' },
              ],
              has_more: false,
            },
          },
        }
  );
  const result = await run(dir, [
    'todo',
    'reopen',
    'PERSONAL-TODO-1',
    '-s',
    'local',
  ]);
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /Reopened for you: Shared review/);
  assert.equal(
    requests[1].url,
    '/api/v3/tasks/PERSONAL-TODO-1?fields=id,name,assigned_to'
  );
  assert.deepEqual(requests[2], {
    method: 'PUT',
    url: '/api/v3/tasks/123',
    auth: 'Bearer test-key',
    body: {
      record: { assigned_to: [{ id: '111', type: 'user', status: 'pending' }] },
    },
  });
  assert.equal(requests.length, 3);
});

test('colon-separated reopen accepts a numeric ID and skips an already pending assignment', async t => {
  const { dir, requests } = await setup(t, req =>
    req.url === '/api/v1/me'
      ? { user: { id: '111' } }
      : {
          record: {
            id: '123',
            name: 'Review notes',
            assigned_to: {
              records: [{ id: '111', type: 'user', status: 'pending' }],
              has_more: false,
            },
          },
        }
  );
  const result = await run(dir, ['todo:reopen', '123']);
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /Already pending for you/);
  assert.equal(requests.length, 2);
});

test('reopen refuses to change someone else assignment', async t => {
  const { dir, requests } = await setup(t, req =>
    req.url === '/api/v1/me'
      ? { user: { id: '111' } }
      : {
          record: {
            id: '123',
            name: 'Other review',
            assigned_to: {
              records: [{ id: '222', type: 'user', status: 'completed' }],
              has_more: false,
            },
          },
        }
  );
  const result = await run(dir, ['todo', 'reopen', '123']);
  assert.equal(result.code, 1);
  assert.match(result.stderr, /not assigned to you/);
  assert.equal(requests.length, 2);
});

test('reopen reports update failures without success output', async t => {
  const { dir, requests } = await setup(t, req =>
    req.url === '/api/v1/me'
      ? { user: { id: '111' } }
      : req.method === 'PUT'
      ? { status: 403, error: 'Forbidden' }
      : {
          record: {
            id: '123',
            name: 'Review notes',
            assigned_to: {
              records: [{ id: '111', type: 'user', status: 'completed' }],
              has_more: false,
            },
          },
        }
  );
  const result = await run(dir, ['todo', 'reopen', '123']);
  assert.equal(result.code, 1);
  assert.match(result.stderr, /HTTP 403/);
  assert.doesNotMatch(result.stdout, /Reopened/);
  assert.equal(requests.length, 3);
});

test('reopen validates arguments and documents its identifier', async t => {
  const { dir, requests } = await setup(t);
  assert.match(
    (await run(dir, ['todo', 'reopen'])).stderr,
    /Usage: aha todo reopen/
  );
  assert.match(
    (await run(dir, ['todo', 'reopen', '../me'])).stderr,
    /Usage: aha todo reopen/
  );
  assert.match(
    (await run(dir, ['todo', 'reopen', '123', '456'])).stderr,
    /Usage: aha todo reopen/
  );
  assert.equal(requests.length, 0);
  const help = await run(dir, ['todo', 'reopen', '--help']);
  assert.equal(help.code, 0);
  assert.match(help.stdout, /aha todo reopen <id-or-reference> \[flags\]/);
});

test('v3 list checks my assignment rather than another assignee and still follows cursors', async t => {
  const { dir, requests } = await setup(t, req => {
    if (req.url === '/api/v1/me') return { user: { id: '111' } };
    const after = new URL(req.url, 'http://localhost').searchParams.get(
      'after'
    );
    return {
      records: after
        ? [
            {
              id: '456',
              name: 'My pending task',
              assigned_to: {
                records: [{ id: '111', type: 'user', status: 'pending' }],
                has_more: false,
              },
            },
          ]
        : [
            {
              id: '123',
              name: 'My completed task',
              assigned_to: {
                records: [
                  { id: '111', type: 'user', status: 'completed' },
                  { id: '222', type: 'user', status: 'pending' },
                ],
                has_more: false,
              },
            },
            {
              id: '124',
              name: 'Project assignment',
              assigned_to: {
                records: [
                  { id: '111', type: 'project', status: 'pending' },
                  { id: '222', type: 'user', status: 'pending' },
                ],
                has_more: false,
              },
            },
          ],
      pagination: { has_more: !after, next_cursor: after ? null : 'page-two' },
    };
  });
  const result = await run(dir, ['todo', 'list']);
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /My pending task/);
  assert.doesNotMatch(result.stdout, /My completed task|Project assignment/);
  assert.equal(requests.length, 3);
});

test('list refuses an invalid fallback response instead of silently omitting a task', async t => {
  const { dir } = await setup(t, req =>
    req.url === '/api/v1/me'
      ? { user: { id: '111' } }
      : {
          records: [
            {
              id: '123',
              name: 'Many assignees',
              assigned_to: {
                records: [{ id: '222', type: 'user', status: 'pending' }],
                has_more: true,
              },
            },
          ],
          pagination: { has_more: false, next_cursor: null },
        }
  );
  const result = await run(dir, ['todo', 'list']);
  assert.equal(result.code, 1);
  assert.match(
    result.stderr,
    /Could not retrieve the full to-do assignment list/
  );
  assert.equal(result.stdout, '');
});

test('v3 list rejects a repeated cursor rather than looping or showing a partial list', async t => {
  const { dir, requests } = await setup(t, req =>
    req.url === '/api/v1/me'
      ? { user: { id: '111' } }
      : {
          records: [],
          pagination: { has_more: true, next_cursor: 'same-cursor' },
        }
  );
  const result = await run(dir, ['todo', 'list']);
  assert.equal(result.code, 1);
  assert.match(result.stderr, /invalid pagination cursor/);
  assert.equal(result.stdout, '');
  assert.equal(requests.length, 3);
});

test('v3 status updates refuse a project assignment with the same ID as the user', async t => {
  const { dir, requests } = await setup(t, req =>
    req.url === '/api/v1/me'
      ? { user: { id: '111' } }
      : {
          record: {
            id: '123',
            name: 'Project assignment',
            assigned_to: {
              records: [{ id: '111', type: 'project', status: 'pending' }],
              has_more: false,
            },
          },
        }
  );
  const result = await run(dir, ['todo', 'complete', '123']);
  assert.equal(result.code, 1);
  assert.match(result.stderr, /not assigned to you/);
  assert.equal(requests.length, 2);
});
