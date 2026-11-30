import BaseCommand from '../../base';
import { Flags } from '../../lib/flags';
import {
  automationFlags,
  automationIdentifier,
} from '../../lib/automation-api';
import {
  recordListFlags,
  recordListQuery,
  listRecords,
} from '../../lib/record-list';
const { search, ...listFlags } = recordListFlags;
void search;
export default class AutomationLogs extends BaseCommand {
  static description = 'List read-only automation logs (no standalone log API)';
  static args = '<automation-id>';
  static flags = {
    ...automationFlags(false),
    ...listFlags,
    fields: Flags.string({
      description: 'API v3 log fields',
      default: 'default,automation',
    }),
  };
  async run() {
    const query = recordListQuery(this.flags);
    const id = automationIdentifier(this.parse().argv, 'automation', 'logs');
    await this.initAPI();
    await listRecords<import('../../lib/automation-api').AutomationRecord>(
      this,
      'automations/' + encodeURIComponent(id) + '/automation_logs',
      'automation',
      {},
      query,
      {
        columns: ['ID', 'STATE', 'TITLE', 'CREATED'],
        row: record => [
          record.id,
          String(record.severity || '—'),
          String(record.message || ''),
          String(record.created_at || ''),
        ],
      }
    );
  }
}
