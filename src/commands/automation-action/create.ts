import BaseCommand from '../../base';
import { printRecordResult } from '../../lib/record-output';
import { warnEmbedded } from '../../lib/record-api';
import { Flags } from '../../lib/flags';
import {
  AutomationRecord,
  automationFlags,
  ruleEditFlags,
  automationPatch,
  fieldQuery,
} from '../../lib/automation-api';
export default class AutomationActionCreate extends BaseCommand {
  static description = 'Create an automation-action';
  static flags = {
    ...automationFlags(true),
    ...{ input: ruleEditFlags.input },
    automation: Flags.string({
      description: 'Owning automation numeric ID (required)',
    }),
    type: Flags.string({
      description: 'Published action type slug (required)',
    }),
  };
  async run() {
    if (this.parse().argv.length)
      throw new Error('Use flags or --input to create an automation-action.');
    const flags = this.flags;
    const query = fieldQuery(flags);
    const patch = await automationPatch(flags, true, true, this.argv);
    await this.initAPI();
    const response = await this.api.post(
      '/api/v3/automation_actions?' + query,
      { body: { record: patch } }
    );
    const record = (response.body as { record: AutomationRecord }).record;
    warnEmbedded(record);
    printRecordResult(this, record, 'Created automation-action');
  }
}
