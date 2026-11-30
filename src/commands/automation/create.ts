import BaseCommand from '../../base';
import { printRecordResult } from '../../lib/record-output';
import { warnEmbedded } from '../../lib/record-api';
import { Flags } from '../../lib/flags';
import { promptForTitle } from '../../lib/record-input';
import {
  AutomationRecord,
  automationFlags,
  ruleEditFlags,
  automationPatch,
  fieldQuery,
  resolveAutomationWorkspace,
} from '../../lib/automation-api';
export default class AutomationCreate extends BaseCommand {
  static description = 'Create an automation';
  static flags = {
    ...automationFlags(false),
    ...ruleEditFlags,
    workspace: Flags.string({
      description: 'Owning workspace ID/prefix (required)',
    }),
    recordType: Flags.string({
      description: 'Published trigger record type, e.g. feature (required)',
    }),
  };
  async run() {
    if (this.parse().argv.length)
      throw new Error('Use flags or --input to create an automation.');
    const flags = { ...this.flags };
    if (flags.input === undefined)
      flags.title = await promptForTitle(flags.title, Boolean(flags.json));
    const query = fieldQuery(flags);
    const patch = await automationPatch(flags, true, false, this.argv);
    await this.initAPI();
    await resolveAutomationWorkspace(this.api, patch);
    const response = await this.api.post('/api/v3/automations?' + query, {
      body: { record: patch },
    });
    const record = (response.body as { record: AutomationRecord }).record;
    warnEmbedded(record);
    printRecordResult(this, record, 'Created automation');
  }
}
