import BaseCommand from '../../base';
import { Flags } from '../../lib/flags';
import { prompt } from 'inquirer';
import {
  automationFlags,
  automationIdentifier,
  fetchAutomation,
  numericId,
} from '../../lib/automation-api';
export default class AutomationActionDelete extends BaseCommand {
  static description =
    'Delete an automation-action (requires --yes in scripts)';
  static args = '<numeric-id>';
  static flags = {
    ...BaseCommand.flags,
    json: automationFlags().json,
    yes: Flags.boolean({
      char: 'y',
      description: 'Confirm deletion without prompting',
    }),
  };
  async run() {
    const id = automationIdentifier(
      this.parse().argv,
      'automation-action',
      'delete'
    );
    if (!this.flags.yes && (!process.stdin.isTTY || this.flags.json))
      throw new Error(
        'Use --yes to delete without an interactive confirmation.'
      );
    await this.initAPI();
    const record = await fetchAutomation(
      this.api,
      true,
      id,
      new URLSearchParams({ fields: 'id,type' })
    );
    const resolved = numericId(record.id, 'API record');
    if (!this.flags.yes) {
      const { confirmed } = await prompt<{ confirmed: boolean }>({
        type: 'confirm',
        name: 'confirmed',
        default: false,
        message:
          'Delete automation-action ' +
          (record.name || record.type || resolved) +
          '?' +
          '',
      });
      if (!confirmed) {
        this.log('Deletion canceled.');
        return;
      }
    }
    await this.api.delete(
      '/api/v3/automation_actions/' + encodeURIComponent(resolved)
    );
    if (this.flags.json)
      this.log(JSON.stringify({ id: resolved, deleted: true }, null, 2));
    else this.log('Deleted automation-action: ' + resolved);
  }
}
