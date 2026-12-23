import BaseCommand from '../../base';
import { updateTodoStatus } from '../../lib/todo-status';
import { todoFlags } from '../../lib/todo-api';

export default class TodoReopen extends BaseCommand {
  static description = 'Reopen your assignment';
  static args = '<id-or-reference>';
  static flags = todoFlags;

  async run() {
    await updateTodoStatus(this, 'pending');
  }
}
