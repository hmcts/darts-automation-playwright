import { type NewUserDetails, type CreatedUserRecord } from '../data/user';
import { type AdminUsersPage } from '../pages/admin/users.page';
import { type AdminUserRecordPage } from '../pages/admin/user-record.page';
import { type AdminEditUserPage } from '../pages/admin/edit-user.page';
import { type AdminConfirmEmailChangePage } from '../pages/admin/confirm-email-change.page';
import { createLogger } from '../support/logger';

const log = createLogger('update-user');

export class UpdateUserFlow {
  constructor(
    private readonly users: AdminUsersPage,
    private readonly record: AdminUserRecordPage,
    private readonly editUser: AdminEditUserPage,
    private readonly emailConfirmation: AdminConfirmEmailChangePage,
    private readonly createdUsers: CreatedUserRecord[],
  ) {}

  async updateAndFind(
    original: NewUserDetails,
    changes: NewUserDetails,
    id: number,
  ): Promise<void> {
    await this.record.expectRecord(original, id);
    await this.record.startEditing();
    await this.editUser.expectDetails(original);
    await this.editUser.changeAndSave(changes);
    await this.emailConfirmation.expectEmails(original.email, changes.email);
    await this.emailConfirmation.confirm();
    await this.record.expectMessage(id, 'User updated');
    const created = this.createdUsers.find((user) => user.id === id);
    if (created) created.email = changes.email;
    log.info(`User record ${id} updated`);
    await this.record.expectRecord(changes, id);
    await this.users.findAndOpen(changes);
    await this.record.expectRecord(changes, id);
  }
}
