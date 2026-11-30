#!/usr/bin/env node
import Login from './commands/auth/login';
import Check from './commands/auth/check';
import Build from './commands/extension/build';
import Create from './commands/extension/create';
import Install from './commands/extension/install';
import Tail from './commands/extension/tail';
import Uninstall from './commands/extension/uninstall';
import Watch from './commands/extension/watch';
import AddContribution from './commands/extension/add-contribution';
import TodoCreate from './commands/todo/create';
import TodoList from './commands/todo/list';
import TodoComplete from './commands/todo/complete';
import TodoReopen from './commands/todo/reopen';
import TodoView from './commands/todo/view';
import TodoEdit from './commands/todo/edit';
import TodoDelete from './commands/todo/delete';
import FeatureCreate from './commands/feature/create';
import FeatureView from './commands/feature/view';
import FeatureEdit from './commands/feature/edit';
import FeatureList from './commands/feature/list';
import FeatureDelete from './commands/feature/delete';
import RequirementCreate from './commands/requirement/create';
import RequirementList from './commands/requirement/list';
import RequirementView from './commands/requirement/view';
import RequirementEdit from './commands/requirement/edit';
import RequirementDelete from './commands/requirement/delete';
import EpicCreate from './commands/epic/create';
import EpicList from './commands/epic/list';
import EpicView from './commands/epic/view';
import EpicEdit from './commands/epic/edit';
import EpicDelete from './commands/epic/delete';
import ReleaseCreate from './commands/release/create';
import ReleaseList from './commands/release/list';
import ReleaseView from './commands/release/view';
import ReleaseEdit from './commands/release/edit';
import ReleaseDelete from './commands/release/delete';
import ReleasePhaseCreate from './commands/release-phase/create';
import ReleasePhaseList from './commands/release-phase/list';
import ReleasePhaseView from './commands/release-phase/view';
import ReleasePhaseEdit from './commands/release-phase/edit';
import ReleasePhaseDelete from './commands/release-phase/delete';
import IterationCreate from './commands/iteration/create';
import IterationList from './commands/iteration/list';
import IterationView from './commands/iteration/view';
import IterationEdit from './commands/iteration/edit';
import IterationDelete from './commands/iteration/delete';
import WorkspaceCreate from './commands/workspace/create';
import WorkspaceList from './commands/workspace/list';
import WorkspaceView from './commands/workspace/view';
import WorkspaceEdit from './commands/workspace/edit';
import CommentCreate from './commands/comment/create';
import CommentList from './commands/comment/list';
import CommentView from './commands/comment/view';
import CommentEdit from './commands/comment/edit';
import CommentDelete from './commands/comment/delete';
import TagCreate from './commands/tag/create';
import TagList from './commands/tag/list';
import TagView from './commands/tag/view';
import TagEdit from './commands/tag/edit';
import TagDelete from './commands/tag/delete';
import KeyResultCreate from './commands/key-result/create';
import KeyResultList from './commands/key-result/list';
import KeyResultView from './commands/key-result/view';
import KeyResultEdit from './commands/key-result/edit';
import KeyResultDelete from './commands/key-result/delete';
import IdeaList from './commands/idea/list';
import IdeaView from './commands/idea/view';
import IdeaPortalList from './commands/idea-portal/list';
import IdeaPortalView from './commands/idea-portal/view';
import PortalUserList from './commands/portal-user/list';
import PortalUserView from './commands/portal-user/view';
import IdeaUserList from './commands/idea-user/list';
import IdeaUserView from './commands/idea-user/view';
import IdeaOrganizationList from './commands/idea-organization/list';
import IdeaOrganizationView from './commands/idea-organization/view';
import IdeaEndorsementList from './commands/idea-endorsement/list';
import IdeaEndorsementView from './commands/idea-endorsement/view';
import AutomationCreate from './commands/automation/create';
import AutomationList from './commands/automation/list';
import AutomationView from './commands/automation/view';
import AutomationEdit from './commands/automation/edit';
import AutomationDelete from './commands/automation/delete';
import AutomationLogs from './commands/automation/logs';
import AutomationActionCreate from './commands/automation-action/create';
import AutomationActionList from './commands/automation-action/list';
import AutomationActionView from './commands/automation-action/view';
import AutomationActionEdit from './commands/automation-action/edit';
import AutomationActionDelete from './commands/automation-action/delete';
import CustomFieldList from './commands/custom-field/list';
import CustomFieldView from './commands/custom-field/view';
import CustomFieldCreate from './commands/custom-field/create';
import CustomFieldEdit from './commands/custom-field/edit';
import CustomFieldOptionList from './commands/custom-field-option/list';
import CustomFieldOptionView from './commands/custom-field-option/view';
import CustomFieldOptionCreate from './commands/custom-field-option/create';
import CustomFieldOptionEdit from './commands/custom-field-option/edit';
import CustomFieldOptionDelete from './commands/custom-field-option/delete';
import CompetitorCreate from './commands/competitor/create';
import CompetitorList from './commands/competitor/list';
import CompetitorView from './commands/competitor/view';
import CompetitorEdit from './commands/competitor/edit';
import CompetitorDelete from './commands/competitor/delete';
import PersonaCreate from './commands/persona/create';
import PersonaList from './commands/persona/list';
import PersonaView from './commands/persona/view';
import PersonaEdit from './commands/persona/edit';
import PersonaDelete from './commands/persona/delete';
import GoalCreate from './commands/goal/create';
import GoalList from './commands/goal/list';
import GoalView from './commands/goal/view';
import GoalEdit from './commands/goal/edit';
import GoalDelete from './commands/goal/delete';
import InitiativeCreate from './commands/initiative/create';
import InitiativeList from './commands/initiative/list';
import InitiativeView from './commands/initiative/view';
import InitiativeEdit from './commands/initiative/edit';
import InitiativeDelete from './commands/initiative/delete';
import BaseCommand from './base';
import { FlagDefinition } from './lib/flags';

const VERSION = '3.0.0';

interface CommandClass {
  new (argv: string[]): BaseCommand;
  description: string;
  args?: string;
  flags: Record<string, FlagDefinition>;
}

const COMMANDS: Record<string, CommandClass> = {
  'auth:login': Login,
  'auth:check': Check,
  'extension:build': Build,
  'extension:create': Create,
  'extension:install': Install,
  'extension:tail': Tail,
  'extension:uninstall': Uninstall,
  'extension:watch': Watch,
  'extension:add-contribution': AddContribution,
  'todo:create': TodoCreate,
  'todo:list': TodoList,
  'todo:complete': TodoComplete,
  'todo:reopen': TodoReopen,
  'todo:view': TodoView,
  'todo:edit': TodoEdit,
  'todo:delete': TodoDelete,
  'requirement:create': RequirementCreate,
  'requirement:list': RequirementList,
  'requirement:view': RequirementView,
  'requirement:edit': RequirementEdit,
  'requirement:delete': RequirementDelete,
  'initiative:create': InitiativeCreate,
  'initiative:list': InitiativeList,
  'initiative:view': InitiativeView,
  'initiative:edit': InitiativeEdit,
  'initiative:delete': InitiativeDelete,
  'key-result:create': KeyResultCreate,
  'key-result:list': KeyResultList,
  'key-result:view': KeyResultView,
  'key-result:edit': KeyResultEdit,
  'key-result:delete': KeyResultDelete,
  'idea:list': IdeaList,
  'idea:view': IdeaView,
  'idea-portal:list': IdeaPortalList,
  'idea-portal:view': IdeaPortalView,
  'portal-user:list': PortalUserList,
  'portal-user:view': PortalUserView,
  'idea-user:list': IdeaUserList,
  'idea-user:view': IdeaUserView,
  'idea-organization:list': IdeaOrganizationList,
  'idea-organization:view': IdeaOrganizationView,
  'idea-endorsement:list': IdeaEndorsementList,
  'idea-endorsement:view': IdeaEndorsementView,
  'automation:create': AutomationCreate,
  'automation:list': AutomationList,
  'automation:view': AutomationView,
  'automation:edit': AutomationEdit,
  'automation:delete': AutomationDelete,
  'automation:logs': AutomationLogs,
  'automation-action:create': AutomationActionCreate,
  'automation-action:list': AutomationActionList,
  'automation-action:view': AutomationActionView,
  'automation-action:edit': AutomationActionEdit,
  'automation-action:delete': AutomationActionDelete,
  'custom-field:list': CustomFieldList,
  'custom-field:view': CustomFieldView,
  'custom-field:create': CustomFieldCreate,
  'custom-field:edit': CustomFieldEdit,
  'custom-field-option:list': CustomFieldOptionList,
  'custom-field-option:view': CustomFieldOptionView,
  'custom-field-option:create': CustomFieldOptionCreate,
  'custom-field-option:edit': CustomFieldOptionEdit,
  'custom-field-option:delete': CustomFieldOptionDelete,
  'competitor:create': CompetitorCreate,
  'competitor:list': CompetitorList,
  'competitor:view': CompetitorView,
  'competitor:edit': CompetitorEdit,
  'competitor:delete': CompetitorDelete,
  'persona:create': PersonaCreate,
  'persona:list': PersonaList,
  'persona:view': PersonaView,
  'persona:edit': PersonaEdit,
  'persona:delete': PersonaDelete,
  'goal:create': GoalCreate,
  'goal:list': GoalList,
  'goal:view': GoalView,
  'goal:edit': GoalEdit,
  'goal:delete': GoalDelete,
  'tag:create': TagCreate,
  'tag:list': TagList,
  'tag:view': TagView,
  'tag:edit': TagEdit,
  'tag:delete': TagDelete,
  'comment:create': CommentCreate,
  'comment:list': CommentList,
  'comment:view': CommentView,
  'comment:edit': CommentEdit,
  'comment:delete': CommentDelete,
  'workspace:create': WorkspaceCreate,
  'workspace:list': WorkspaceList,
  'workspace:view': WorkspaceView,
  'workspace:edit': WorkspaceEdit,
  'iteration:create': IterationCreate,
  'iteration:list': IterationList,
  'iteration:view': IterationView,
  'iteration:edit': IterationEdit,
  'iteration:delete': IterationDelete,
  'release-phase:create': ReleasePhaseCreate,
  'release-phase:list': ReleasePhaseList,
  'release-phase:view': ReleasePhaseView,
  'release-phase:edit': ReleasePhaseEdit,
  'release-phase:delete': ReleasePhaseDelete,
  'release:create': ReleaseCreate,
  'release:list': ReleaseList,
  'release:view': ReleaseView,
  'release:edit': ReleaseEdit,
  'release:delete': ReleaseDelete,
  'epic:create': EpicCreate,
  'epic:list': EpicList,
  'epic:view': EpicView,
  'epic:edit': EpicEdit,
  'epic:delete': EpicDelete,
  'feature:create': FeatureCreate,
  'feature:list': FeatureList,
  'feature:view': FeatureView,
  'feature:edit': FeatureEdit,
  'feature:delete': FeatureDelete,
};

const TOPICS: Record<string, { description: string; default?: string }> = {
  auth: { description: 'Authenticate to Aha!' },
  extension: { description: 'Manage extensions' },
  todo: { description: 'Manage to-dos' },
  requirement: { description: 'Manage requirements with API v3' },
  initiative: { description: 'Manage workspace initiatives with API v3' },
  'key-result': {
    description:
      'Manage key results with API v3 (requires Enterprise+ capability)',
  },
  automation: { description: 'Manage automation rules and read-only logs' },
  'automation-action': { description: 'Manage automation actions' },
  'custom-field': {
    description:
      'Manage custom field definitions (separate from record values)',
  },
  'custom-field-option': {
    description: 'Manage choices belonging to custom field definitions',
  },
  'idea-endorsement': {
    description: 'Inspect idea support and linked records (read-only)',
  },
  'idea-organization': {
    description: 'Inspect idea organizations (read-only)',
  },
  idea: { description: 'Inspect ideas with API v3 (read-only)' },
  'idea-portal': { description: 'Look up idea portals (read-only)' },
  'portal-user': { description: 'Look up portal memberships (read-only)' },
  'idea-user': { description: 'Look up idea users (read-only)' },
  competitor: { description: 'Manage workspace competitors with API v3' },
  persona: { description: 'Manage workspace personas with API v3' },
  goal: { description: 'Manage workspace goals with API v3' },
  tag: { description: 'Manage tags with API v3' },
  comment: { description: 'Manage comments and replies with API v3' },
  workspace: {
    description: 'Inspect and configure workspaces and teams with API v3',
  },
  iteration: { description: 'Manage iterations and sprints with API v3' },
  'release-phase': {
    description: 'Manage release phases and milestones with API v3',
  },
  release: { description: 'Manage releases with API v3' },
  epic: { description: 'Manage epics with API v3' },
  feature: { description: 'Manage features with API v3' },
};

function resolveCommand(
  argv: string[]
): { CommandClass: CommandClass; commandArgv: string[] } | null {
  if (argv.length === 0) return null;

  const cmd = COMMANDS[argv[0]];
  if (cmd) return { CommandClass: cmd, commandArgv: argv.slice(1) };

  const spacedCommand = COMMANDS[`${argv[0]}:${argv[1]}`];
  if (spacedCommand) {
    return { CommandClass: spacedCommand, commandArgv: argv.slice(2) };
  }

  return null;
}

function printHelp() {
  console.log(`Aha! CLI v${VERSION}

USAGE
  $ aha <command> [flags]

TOPICS`);
  for (const [name, topic] of Object.entries(TOPICS)) {
    console.log(`  ${name.padEnd(16)} ${topic.description}`);
  }
  console.log(`\nCOMMANDS`);
  for (const [name, cmd] of Object.entries(COMMANDS)) {
    // Only use first line of description in the list
    const desc = (cmd.description || '').split('\n')[0];
    console.log(`  ${name.replace(/:/g, ' ').padEnd(30)} ${desc}`);
  }
  console.log(
    `\nRun "aha <command> --help" for more information about a command.\nColon-separated commands (e.g. "aha auth:login") are also supported.`
  );
}

function printTopicHelp(topicName: string) {
  const topic = TOPICS[topicName];
  if (!topic) return;

  console.log(`${topic.description}\n`);
  console.log('COMMANDS');
  for (const [name, cmd] of Object.entries(COMMANDS)) {
    if (name.startsWith(topicName + ':')) {
      const desc = (cmd.description || '').split('\n')[0];
      console.log(`  ${name.replace(/:/g, ' ').padEnd(30)} ${desc}`);
    }
  }
}

function printCommandHelp(commandId: string, CommandClass: CommandClass) {
  const usageName = commandId.replace(/:/g, ' ');
  console.log(`${CommandClass.description}\n`);
  console.log(`USAGE`);
  const args = CommandClass.args ? ` ${CommandClass.args}` : '';
  console.log(`  $ aha ${usageName}${args} [flags]\n`);

  const flags = CommandClass.flags;
  if (flags && Object.keys(flags).length > 0) {
    console.log('FLAGS');
    for (const [name, def] of Object.entries(flags)) {
      const kebab = name.replace(/([A-Z])/g, '-$1').toLowerCase();
      const charPart = def.char ? `-${def.char}, ` : '    ';
      const valuePart = def.type === 'string' ? '=<value>' : '';
      const defaultPart =
        def.default !== undefined ? ` (default: ${def.default})` : '';
      console.log(
        `  ${charPart}--${kebab}${valuePart}${' '.repeat(
          Math.max(1, 20 - kebab.length - valuePart.length)
        )}${def.description || ''}${defaultPart}`
      );
    }
  }
}

async function main() {
  const argv = process.argv.slice(2);

  // Handle --version
  if (argv.length === 0 || argv[0] === '--version' || argv[0] === '-v') {
    if (argv[0] === '--version' || argv[0] === '-v') {
      console.log(VERSION);
      return;
    }
  }

  // Handle top-level --help or no args
  if (
    argv.length === 0 ||
    argv[0] === '--help' ||
    argv[0] === '-h' ||
    argv[0] === 'help'
  ) {
    printHelp();
    return;
  }

  // Handle topic --help: "aha auth --help" or "aha auth -h"
  if (
    argv.length >= 1 &&
    TOPICS[argv[0]] &&
    (argv.length === 1 ||
      argv[1] === '--help' ||
      argv[1] === '-h' ||
      argv[1] === 'help')
  ) {
    // If it's just the topic name with no default, show topic help
    if (
      !TOPICS[argv[0]].default ||
      argv[1] === '--help' ||
      argv[1] === '-h' ||
      argv[1] === 'help'
    ) {
      printTopicHelp(argv[0]);
      return;
    }
  }

  // Resolve command
  const resolved = resolveCommand(argv);

  if (!resolved) {
    console.error(`Unknown command: ${argv.join(' ')}`);
    console.error('Run "aha --help" for a list of commands.');
    process.exit(1);
  }

  const { CommandClass, commandArgv } = resolved;

  // Handle command-level --help
  if (commandArgv.includes('--help') || commandArgv.includes('-h')) {
    // Find the command ID
    const commandId =
      Object.entries(COMMANDS).find(([, c]) => c === CommandClass)?.[0] || '';
    printCommandHelp(commandId, CommandClass);
    return;
  }

  const cmd = new CommandClass(commandArgv);
  await cmd.execute();
}

main().catch(error => {
  console.error(error.message || error);
  process.exit(1);
});
