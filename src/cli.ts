#!/usr/bin/env node
import Login from './commands/auth/login';
import AuthList from './commands/auth/list';
import Check from './commands/auth/check';
import Build from './commands/extension/build';
import Create from './commands/extension/create';
import Install from './commands/extension/install';
import Tail from './commands/extension/tail';
import Uninstall from './commands/extension/uninstall';
import Watch from './commands/extension/watch';
import AddContribution from './commands/extension/add-contribution';
import TodoCreate from './commands/todo/create';
import TodoList from './commands/todo/list';
import TodoComplete from './commands/todo/complete';
import TodoReopen from './commands/todo/reopen';
import TodoView from './commands/todo/view';
import TodoEdit from './commands/todo/edit';
import TodoDelete from './commands/todo/delete';
import FeatureCreate from './commands/feature/create';
import FeatureView from './commands/feature/view';
import FeatureEdit from './commands/feature/edit';
import FeatureList from './commands/feature/list';
import FeatureDelete from './commands/feature/delete';
import RequirementCreate from './commands/requirement/create';
import RequirementList from './commands/requirement/list';
import RequirementView from './commands/requirement/view';
import RequirementEdit from './commands/requirement/edit';
import RequirementDelete from './commands/requirement/delete';
import EpicCreate from './commands/epic/create';
import EpicList from './commands/epic/list';
import EpicView from './commands/epic/view';
import EpicEdit from './commands/epic/edit';
import EpicDelete from './commands/epic/delete';
import ReleaseCreate from './commands/release/create';
import ReleaseList from './commands/release/list';
import ReleaseView from './commands/release/view';
import ReleaseEdit from './commands/release/edit';
import ReleaseDelete from './commands/release/delete';
import BaseCommand from './base';
import { FlagDefinition } from './lib/flags';
import { formatHelpRows } from './lib/help';

const VERSION = '3.0.0';

interface CommandClass {
  new (argv: string[]): BaseCommand;
  description: string;
  args?: string;
  flags: Record<string, FlagDefinition>;
}

const COMMANDS: Record<string, CommandClass> = {
  'auth:login': Login,
  'auth:list': AuthList,
  'auth:check': Check,
  'extension:build': Build,
  'extension:create': Create,
  'extension:install': Install,
  'extension:tail': Tail,
  'extension:uninstall': Uninstall,
  'extension:watch': Watch,
  'extension:add-contribution': AddContribution,
  'todo:list': TodoList,
  'todo:view': TodoView,
  'todo:create': TodoCreate,
  'todo:edit': TodoEdit,
  'todo:complete': TodoComplete,
  'todo:reopen': TodoReopen,
  'todo:delete': TodoDelete,
  'requirement:create': RequirementCreate,
  'requirement:list': RequirementList,
  'requirement:view': RequirementView,
  'requirement:edit': RequirementEdit,
  'requirement:delete': RequirementDelete,
  'release:create': ReleaseCreate,
  'release:list': ReleaseList,
  'release:view': ReleaseView,
  'release:edit': ReleaseEdit,
  'release:delete': ReleaseDelete,
  'epic:create': EpicCreate,
  'epic:list': EpicList,
  'epic:view': EpicView,
  'epic:edit': EpicEdit,
  'epic:delete': EpicDelete,
  'feature:create': FeatureCreate,
  'feature:list': FeatureList,
  'feature:view': FeatureView,
  'feature:edit': FeatureEdit,
  'feature:delete': FeatureDelete,
};

interface Topic {
  group: string;
  description: string;
  examples: string[];
  default?: string;
}

const TOPICS: Record<string, Topic> = {
  release: {
    group: 'PLANS',
    description: 'Manage releases and parking lots',
    examples: ['list --workspace DEMO'],
  },
  epic: {
    group: 'PLANS',
    description: 'Manage epics',
    examples: ['list --workspace DEMO'],
  },
  feature: {
    group: 'WORK',
    description: 'Manage features',
    examples: ['list --workspace DEMO', 'view DEMO-123'],
  },
  requirement: {
    group: 'WORK',
    description: 'Manage requirements',
    examples: ['list --feature DEMO-123', 'view DEMO-123-1'],
  },
  todo: {
    group: 'WORK',
    description: 'Manage your to-dos',
    examples: [
      'list',
      'list --state completed',
      'create --title "Review release notes"',
    ],
  },
  auth: {
    group: 'SETUP',
    description: 'Sign in, list accounts, and check your connection',
    examples: ['login', 'list', 'check -s acme'],
  },
  extension: {
    group: 'SETUP',
    description: 'Build, install, and manage extensions',
    examples: ['create', 'build'],
  },
};

function resolveCommand(
  argv: string[]
): { CommandClass: CommandClass; commandArgv: string[] } | null {
  if (argv.length === 0) return null;

  const cmd = COMMANDS[argv[0]];
  if (cmd) return { CommandClass: cmd, commandArgv: argv.slice(1) };

  const spacedCommand = COMMANDS[`${argv[0]}:${argv[1]}`];
  if (spacedCommand) {
    return { CommandClass: spacedCommand, commandArgv: argv.slice(2) };
  }

  return null;
}

function printHelp() {
  console.log(`Manage Aha! records and extensions from your terminal.

USAGE
  aha <topic> <action> [flags]`);

  const topics = Object.entries(TOPICS);
  const width = Math.max(...topics.map(([name]) => name.length));
  for (const group of new Set(topics.map(([, topic]) => topic.group))) {
    console.log(`\n${group}`);
    console.log(
      formatHelpRows(
        topics
          .filter(([, topic]) => topic.group === group)
          .map(([name, topic]) => [name, topic.description]),
        width
      )
    );
  }

  console.log(`
FLAGS
  -h, --help      Show help
  -v, --version   Show the installed version

EXAMPLES
  $ aha todo list
  $ aha feature view DEMO-123

LEARN MORE
  aha feature --help        List feature actions
  aha feature list --help   Show flags for listing features`);
}

function printTopicHelp(topicName: string) {
  const topic = TOPICS[topicName];
  const prefix = topicName + ':';
  const actions: [string, string][] = [];
  for (const [id, command] of Object.entries(COMMANDS)) {
    if (id.startsWith(prefix)) {
      actions.push([
        id.slice(prefix.length),
        command.description.split('\n')[0],
      ]);
    }
  }

  console.log(`${topic.description}.

USAGE
  aha ${topicName} <action> [flags]

COMMANDS`);
  console.log(formatHelpRows(actions));
  console.log('\nEXAMPLES');
  for (const example of topic.examples) {
    console.log(`  $ aha ${topicName} ${example}`);
  }
  console.log(`\nLEARN MORE
  aha ${topicName} <action> --help   Show usage and flags for an action`);
}

function printCommandHelp(commandId: string, CommandClass: CommandClass) {
  const usageName = commandId.replace(/:/g, ' ');
  console.log(`${CommandClass.description}\n`);
  console.log(`USAGE`);
  const args = CommandClass.args ? ` ${CommandClass.args}` : '';
  console.log(`  $ aha ${usageName}${args} [flags]\n`);

  const flags = CommandClass.flags;
  if (flags && Object.keys(flags).length > 0) {
    console.log('FLAGS');
    for (const [name, def] of Object.entries(flags)) {
      const kebab = name.replace(/([A-Z])/g, '-$1').toLowerCase();
      const charPart = def.char ? `-${def.char}, ` : '    ';
      const valuePart = def.type === 'string' ? '=<value>' : '';
      const defaultPart =
        def.default !== undefined ? ` (default: ${def.default})` : '';
      console.log(
        `  ${charPart}--${kebab}${valuePart}${' '.repeat(
          Math.max(1, 20 - kebab.length - valuePart.length)
        )}${def.description || ''}${defaultPart}`
      );
    }
  }
}

async function main() {
  const argv = process.argv.slice(2);

  // Handle --version
  if (argv[0] === '--version' || argv[0] === '-v') {
    console.log(VERSION);
    return;
  }

  // Handle top-level --help or no args
  if (
    argv.length === 0 ||
    argv[0] === '--help' ||
    argv[0] === '-h' ||
    argv[0] === 'help'
  ) {
    printHelp();
    return;
  }

  // Handle topic --help: "aha auth --help" or "aha auth -h"
  if (
    argv.length >= 1 &&
    TOPICS[argv[0]] &&
    (argv.length === 1 ||
      argv[1] === '--help' ||
      argv[1] === '-h' ||
      argv[1] === 'help')
  ) {
    // If it's just the topic name with no default, show topic help
    if (
      !TOPICS[argv[0]].default ||
      argv[1] === '--help' ||
      argv[1] === '-h' ||
      argv[1] === 'help'
    ) {
      printTopicHelp(argv[0]);
      return;
    }
  }

  // Resolve command
  const resolved = resolveCommand(argv);

  if (!resolved) {
    console.error(`Unknown command: ${argv.join(' ')}`);
    console.error('Run "aha --help" for a list of commands.');
    process.exit(1);
  }

  const { CommandClass, commandArgv } = resolved;

  // Handle command-level --help
  if (commandArgv.includes('--help') || commandArgv.includes('-h')) {
    // Find the command ID
    const commandId =
      Object.entries(COMMANDS).find(([, c]) => c === CommandClass)?.[0] || '';
    printCommandHelp(commandId, CommandClass);
    return;
  }

  const cmd = new CommandClass(commandArgv);
  await cmd.execute();
}

main().catch(error => {
  console.error(error.message || error);
  process.exit(1);
});
