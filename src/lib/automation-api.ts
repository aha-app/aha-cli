import BaseCommand from '../base';
import AhaAPI from '../api';
import { Flags } from './flags';
import {
  object,
  recordPatch,
  resolveRecordIds,
  warnEmbedded,
} from './record-api';
import { descriptionText } from './record-output';
import { automationShapes } from './automation-shapes';
export { fieldQuery } from './record-api';
export interface AutomationRecord {
  id: string;
  name?: string;
  type?: string;
  enabled?: boolean;
  automation?: { id: string; name?: string };
  [key: string]: unknown;
}
type Shape = {
  type?: string;
  enum?: string[];
  properties?: Record<string, Shape>;
  items?: Shape;
};
export const actionConfigs: Record<string, string> = {
  update_field: 'field',
  update_related_field: 'field',
  create_comment: 'comment',
  create_idea_admin_response: 'comment',
  create_task: 'task',
  create_requirement: 'requirement',
  create_document: 'document',
  create_custom_table_record: 'custom_table_record',
  send_email: 'email',
};
export const actionFields =
  'id,type,automation,field,comment,requirement,task,document,custom_table_record,email,integration_mapping,created_at,updated_at';
export function automationFlags(action = false) {
  return {
    ...BaseCommand.flags,
    json: Flags.boolean({ description: 'Output JSON without prompting' }),
    fields: Flags.string({
      description: 'API v3 fields; embedded collections may be capped',
      default: action
        ? actionFields
        : 'default,enabled,trigger_kind,trigger_record_type,trigger_field,custom_field_definition,values,change_type,link_filter_type,field_worksheet_row,trigger_conditions,automatable,run_count,created_at,updated_at',
    }),
  };
}
export const ruleEditFlags = {
  title: Flags.string({ char: 't', description: 'Automation name' }),
  enabled: Flags.boolean({
    description: 'Enable the rule; --enabled=false disables it',
  }),
  triggerKind: Flags.string({
    description: 'field_changed, record_created or delayed_field_changed',
  }),
  triggerField: Flags.string({
    description:
      'Published trigger field slug; complex configuration uses --input',
  }),
  input: Flags.string({
    description: 'Writable JSON object from a file, or - for stdin',
  }),
};
export function numericId(value: unknown, label: string): string {
  if (typeof value !== 'string' || !/^\d+$/.test(value))
    throw new Error(label + ' requires a numeric string ID.');
  return value;
}
export function automationIdentifier(
  args: string[],
  topic: string,
  action: string
) {
  if (args.length !== 1)
    throw new Error('Usage: aha ' + topic + ' ' + action + ' <numeric-id>');
  return numericId(args[0], topic);
}
function validateShape(value: unknown, schema: Shape, label: string) {
  if (schema.type === 'object') {
    const entry = object(value, label);
    for (const [key, item] of Object.entries(entry)) {
      const child = schema.properties?.[key];
      if (!child)
        throw new Error('Unknown or read-only field: ' + label + '.' + key);
      validateShape(item, child, label + '.' + key);
    }
  } else if (schema.type === 'array') {
    if (!Array.isArray(value)) throw new Error(label + ' must be an array.');
    value.forEach(item => validateShape(item, schema.items || {}, label));
  } else if (schema.type && typeof value !== schema.type)
    throw new Error(label + ' must be a ' + schema.type + '.');
  if (schema.enum && !schema.enum.includes(String(value)))
    throw new Error(label + ' must be one of: ' + schema.enum.join(', '));
  if (label.endsWith('_id') || label.endsWith('.id')) numericId(value, label);
}
export async function automationPatch(
  flags: Record<string, string | boolean>,
  create: boolean,
  action: boolean,
  argv: string[]
) {
  const shape: Shape = action ? automationShapes.action : automationShapes.rule;
  const explicitEnabled = argv.some(
    x => x === '--enabled' || x.startsWith('--enabled=')
  );
  const patch = await recordPatch(flags, create, {
    resource: action ? 'automation-action' : 'automation',
    writable: new Set(Object.keys(shape.properties || {})),
    references: action ? {} : { project_id: 'projects' },
    flagKeys: action
      ? { automation: 'automation_id', type: 'type' }
      : {
          title: 'name',
          workspace: 'project_id',
          triggerKind: 'trigger_kind',
          triggerField: 'trigger_field',
          recordType: 'trigger_record_type',
        },
    validate(patch) {
      if (!action && explicitEnabled) {
        if ('enabled' in patch)
          throw new Error(
            'Supply enabled through either --input or --enabled, not both.'
          );
        patch.enabled = flags.enabled;
      }
      if (!create)
        for (const key of action
          ? ['type', 'automation_id']
          : ['project_id', 'trigger_record_type', 'custom_table_id']) {
          if (key in patch)
            throw new Error(key + ' can only be set on create.');
        }
      // Validate workspace references through the shared resolver, all other IDs remain numeric.
      const local = { ...patch };
      delete local.project_id;
      validateShape(local, shape, action ? 'action' : 'automation');
      if (create) {
        for (const key of action
          ? ['automation_id', 'type']
          : ['name', 'project_id', 'trigger_record_type']) {
          if (!patch[key]) throw new Error(key + ' is required.');
        }
      }
      if (!Object.keys(patch).length)
        throw new Error('Supply at least one field to edit.');
    },
  });
  if (action && create) validateActionConfig(patch, String(patch.type), true);
  return patch;
}
export function resolveAutomationWorkspace(
  api: AhaAPI,
  patch: Record<string, unknown>
) {
  return resolveRecordIds(api, patch, { project_id: 'projects' });
}
function validateActionConfig(
  patch: Record<string, unknown>,
  type: string,
  create: boolean
) {
  const config = actionConfigs[type];
  for (const key of Object.keys(automationShapes.action.properties)) {
    if (!['automation_id', 'type', config].includes(key) && key in patch)
      throw new Error(key + ' does not apply to action type ' + type + '.');
  }
  if (create && config && !patch[config])
    throw new Error(config + ' configuration is required for ' + type + '.');
}
function complete(value: unknown): void {
  if (Array.isArray(value)) value.forEach(complete);
  else if (value && typeof value === 'object') {
    const obj = object(value, 'configuration');
    if (obj.has_more === true)
      throw new Error(
        'The action configuration is incomplete; nothing was written. Retrieve the full configuration before editing.'
      );
    Object.values(obj).forEach(complete);
  }
}
// Action converters replace their configuration. Reconstruct only its writable
// shape, then merge requested keys so an edit cannot reset omitted settings.
function writableConfig(value: unknown, shape: Shape): unknown {
  if (shape.type === 'array') {
    const items = Array.isArray(value)
      ? value
      : object(value, 'configuration collection').records;
    if (!Array.isArray(items))
      throw new Error(
        'The API did not return a complete configuration array; nothing was written.'
      );
    return items.map(item => writableConfig(item, shape.items || {}));
  }
  if (shape.type === 'object') {
    const source = object(value, 'configuration');
    const result: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(shape.properties || {})) {
      if (source[key] !== undefined && source[key] !== null)
        result[key] = writableConfig(source[key], child);
    }
    return result;
  }
  if (shape.type === 'string' && value && typeof value === 'object')
    return numericId(object(value, 'configuration ID').id, 'configuration ID');
  return value;
}
export function preserveActionConfig(
  patch: Record<string, unknown>,
  current: AutomationRecord
) {
  if (typeof current.type !== 'string')
    throw new Error(
      'The API did not return the action type; nothing was written.'
    );
  validateActionConfig(patch, current.type, false);
  const key = actionConfigs[current.type];
  if (!key || !(key in patch))
    throw new Error(
      'Supply supported configuration for action type ' + current.type + '.'
    );
  if (!current[key] || typeof current[key] !== 'object')
    throw new Error(
      'The API did not return the existing configuration; nothing was written.'
    );
  complete(current[key]);
  const config = object(current[key], 'configuration');
  const requested = object(patch[key], key);
  if (
    (key === 'task' && config.assigned_to_user === 'values') ||
    (key === 'email' && config.to === 'values')
  ) {
    const mode = key === 'task' ? 'assigned_to_user' : 'to';
    if (
      (!requested[mode] || requested[mode] === 'values') &&
      !('values' in requested)
    )
      throw new Error(
        'The API cannot expose existing action assignees/recipients. Supply an explicit values array or a different assignee/recipient mode; nothing was written.'
      );
  }
  const shape = (automationShapes.action.properties as Record<string, Shape>)[
    key
  ];
  const previous = object(writableConfig(current[key], shape), 'configuration');
  const result = { [key]: { ...previous, ...requested } };
  validateShape(result, automationShapes.action, 'action');
  return result;
}
export async function fetchAutomation(
  api: AhaAPI,
  action: boolean,
  id: string,
  query: URLSearchParams
): Promise<AutomationRecord> {
  const result = await api.get(
    '/api/v3/' +
      (action ? 'automation_actions' : 'automations') +
      '/' +
      encodeURIComponent(id) +
      '?' +
      query
  );
  return (result.body as { record: AutomationRecord }).record;
}
export function printAutomation(
  command: BaseCommand,
  record: AutomationRecord
) {
  warnEmbedded(record);
  if (command.flags.json) {
    command.log(JSON.stringify(record, null, 2));
    return;
  }
  command.log(
    record.id +
      (record.name ? ': ' + record.name : record.type ? ': ' + record.type : '')
  );
  for (const [key, value] of Object.entries(record)) {
    if (['id', 'name', 'type'].includes(key)) continue;
    if (typeof value === 'boolean')
      command.log(key + ': ' + (value ? 'yes' : 'no'));
    else if (value !== undefined && value !== null)
      command.log(
        key +
          ': ' +
          (typeof value === 'object'
            ? JSON.stringify(
                value,
                (key, item) =>
                  key === 'body' && typeof item === 'string'
                    ? descriptionText(item)
                    : item,
                2
              )
            : String(value))
      );
  }
}
