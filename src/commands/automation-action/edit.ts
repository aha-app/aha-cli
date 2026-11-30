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
  preserveActionConfig,
  fetchAutomation,
  actionFields,
} from '../../lib/automation-api';
export default class AutomationActionEdit extends BaseCommand {
  static description = 'Edit an automation-action with only requested changes';
  static args = '<numeric-id>';
  static flags = {
    ...automationFlags(true),
    ...{ input: ruleEditFlags.input },
  };
  async run() {
    const id = automationIdentifier(
      this.parse().argv,
      'automation-action',
      'edit'
    );
    const flags = this.flags;
    const query = fieldQuery(flags);
    let patch = await automationPatch(flags, false, true, this.argv);
    await this.initAPI();
    patch = preserveActionConfig(
      patch,
      await fetchAutomation(
        this.api,
        true,
        id,
        new URLSearchParams({ fields: actionFields })
      )
    );
    const response = await this.api.put(
      '/api/v3/automation_actions/' + encodeURIComponent(id) + '?' + query,
      { body: { record: patch } }
    );
    const record = (response.body as { record: AutomationRecord }).record;
    warnEmbedded(record);
    printRecordResult(this, record, 'Updated automation-action');
  }
}
