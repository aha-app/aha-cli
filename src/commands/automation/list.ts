import BaseCommand from '../../base';
import { Flags } from '../../lib/flags';
import {
  automationFlags,
  resolveAutomationWorkspace,
} from '../../lib/automation-api';
import {
  recordListFlags,
  recordListQuery,
  listRecords,
} from '../../lib/record-list';
export default class AutomationList extends BaseCommand {
  static description = 'List automation rules in an explicit workspace';
  static flags = {
    ...automationFlags(false),
    ...recordListFlags,
    workspace: Flags.string({ description: 'Workspace ID/prefix (required)' }),
  };
  async run() {
    const query = recordListQuery(this.flags);
    if (this.parse().argv.length)
      throw new Error('Unexpected positional arguments.');
    if (
      typeof this.flags.workspace !== 'string' ||
      !/^[A-Za-z0-9][A-Za-z0-9-]*$/.test(this.flags.workspace)
    )
      throw new Error('An explicit --workspace ID/prefix is required.');
    const parents = { project_id: this.flags.workspace };
    await this.initAPI();
    await resolveAutomationWorkspace(this.api, parents);
    await listRecords<import('../../lib/automation-api').AutomationRecord>(
      this,
      'automations',
      'automation',
      parents,
      query,
      {
        columns: ['ID', 'STATE', 'TITLE'],
        row: record => [
          record.id,
          record.enabled === undefined
            ? '—'
            : record.enabled
            ? 'enabled'
            : 'disabled',
          record.name || '',
        ],
      }
    );
  }
}
