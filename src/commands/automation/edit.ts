import BaseCommand from '../../base';
import { printRecordResult } from '../../lib/record-output';
import { warnEmbedded } from '../../lib/record-api';
import {
  AutomationRecord,
  automationFlags,
  ruleEditFlags,
  automationPatch,
  fieldQuery,
  automationIdentifier,
  resolveAutomationWorkspace,
} from '../../lib/automation-api';
export default class AutomationEdit extends BaseCommand {
  static description = 'Edit an automation with only requested changes';
  static args = '<numeric-id>';
  static flags = { ...automationFlags(false), ...ruleEditFlags };
  async run() {
    const id = automationIdentifier(this.parse().argv, 'automation', 'edit');
    const flags = this.flags;
    const query = fieldQuery(flags);
    const patch = await automationPatch(flags, false, false, this.argv);
    await this.initAPI();
    await resolveAutomationWorkspace(this.api, patch);
    const response = await this.api.put(
      '/api/v3/automations/' + encodeURIComponent(id) + '?' + query,
      { body: { record: patch } }
    );
    const record = (response.body as { record: AutomationRecord }).record;
    warnEmbedded(record);
    printRecordResult(this, record, 'Updated automation');
  }
}
