import BaseCommand from '../../base';
import {
  automationFlags,
  automationIdentifier,
  fieldQuery,
  fetchAutomation,
  printAutomation,
} from '../../lib/automation-api';
export default class AutomationActionView extends BaseCommand {
  static description = 'View an automation-action by numeric ID';
  static args = '<numeric-id>';
  static flags = automationFlags(true);
  async run() {
    const id = automationIdentifier(
      this.parse().argv,
      'automation-action',
      'view'
    );
    const query = fieldQuery(this.flags);
    await this.initAPI();
    printAutomation(this, await fetchAutomation(this.api, true, id, query));
  }
}
