import BaseCommand from '../../base';
import { Flags } from '../../lib/flags';
import { automationFlags, numericId } from '../../lib/automation-api';
import {
  recordListFlags,
  recordListQuery,
  listRecords,
} from '../../lib/record-list';
const { search, ...listFlags } = recordListFlags;
void search;
export default class AutomationActionList extends BaseCommand {
  static description = 'List actions owned by an automation';
  static flags = {
    ...automationFlags(true),
    ...listFlags,
    automation: Flags.string({
      description: 'Owning automation numeric ID (required)',
    }),
  };
  async run() {
    const query = recordListQuery(this.flags);
    if (this.parse().argv.length)
      throw new Error('Unexpected positional arguments.');
    const parents = {
      automation_id: numericId(this.flags.automation, '--automation'),
    };
    await this.initAPI();
    await listRecords<import('../../lib/automation-api').AutomationRecord>(
      this,
      'automation_actions',
      'automation-action',
      parents,
      query,
      {
        columns: ['ID', 'STATE', 'TITLE', 'AUTOMATION'],
        row: record => [
          record.id,
          '—',
          record.type || '',
          typeof record.automation === 'object' && record.automation
            ? String(record.automation.name || record.automation.id || '')
            : '',
        ],
      }
    );
  }
}
