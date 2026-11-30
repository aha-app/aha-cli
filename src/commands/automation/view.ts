import BaseCommand from '../../base';
import {
  automationFlags,
  automationIdentifier,
  fieldQuery,
  fetchAutomation,
  printAutomation,
} from '../../lib/automation-api';
export default class AutomationView extends BaseCommand {
  static description = 'View an automation by numeric ID';
  static args = '<numeric-id>';
  static flags = automationFlags(false);
  async run() {
    const id = automationIdentifier(this.parse().argv, 'automation', 'view');
    const query = fieldQuery(this.flags);
    await this.initAPI();
    printAutomation(this, await fetchAutomation(this.api, false, id, query));
  }
}
