import BaseCommand from '../../base';
import { listAccounts } from '../../lib/accounts';
import { Flags } from '../../lib/flags';
import { printTable } from '../../lib/record-output';

export default class AuthList extends BaseCommand {
  static description = `List saved Aha! accounts without checking credentials
Set AHA_SUBDOMAIN to a saved alias. Use -s or --subdomain to override it.`;
  static flags = {
    json: Flags.boolean({ description: 'Output JSON for scripts' }),
  };

  async run() {
    if (this.parse().argv.length)
      throw new Error('Usage: aha auth list [--json]');
    const accounts = listAccounts();
    if (this.flags.json) {
      this.log(JSON.stringify(accounts, null, 2));
      return;
    }
    if (!accounts.length) {
      this.log('No saved Aha! accounts. Run aha auth login to add one.');
      return;
    }

    const selected = accounts.find(
      account => account.alias === process.env.AHA_SUBDOMAIN
    );
    printTable(
      this,
      ['ALIAS', 'URL', 'EMAIL'],
      accounts.map(({ alias, url, email }) => [
        alias === selected?.alias ? `${alias} *` : alias,
        url ?? '-',
        email ?? '-',
      ])
    );
    const alternate = accounts.find(account => account !== selected);
    const { alias } = alternate ?? accounts[0];
    const example = /^[a-zA-Z0-9_.-]+$/.test(alias)
      ? alias
      : `'${alias.replace(/'/g, "'\\''")}'`;
    this.log();
    if (selected) {
      this.log('* Default account (AHA_SUBDOMAIN)');
      this.log();
    }
    this.log(
      selected && alternate
        ? 'Override the default for one command.'
        : 'Use -s <alias> to select an account.'
    );
    this.log(`  $ aha todo list -s ${example}`);
    this.log();
    if (selected) {
      this.log('Clear the default account.');
      this.log('  $ unset AHA_SUBDOMAIN');
    } else {
      this.log('Set a default account for this shell.');
      this.log(`  $ export AHA_SUBDOMAIN=${example}`);
    }
  }
}
