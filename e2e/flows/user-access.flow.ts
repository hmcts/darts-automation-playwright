import { type NewUserDetails } from '../data/user';
import { type AdminUsersPage } from '../pages/admin/users.page';
import { type AdminUserRecordPage } from '../pages/admin/user-record.page';
import { type AdminDeactivateUserPage } from '../pages/admin/deactivate-user.page';
import { type AdminReactivateUserPage } from '../pages/admin/reactivate-user.page';
import { createLogger } from '../support/logger';

const log = createLogger('user-access');

export class UserAccessFlow {
  constructor(
    private readonly users: AdminUsersPage,
    private readonly record: AdminUserRecordPage,
    private readonly deactivateUser: AdminDeactivateUserPage,
    private readonly reactivateUser: AdminReactivateUserPage,
  ) {}

  async deactivateAndReactivate(user: NewUserDetails, id: number): Promise<void> {
    await this.record.startDeactivation();
    await this.deactivateUser.expectWarning(user.fullName);
    await this.deactivateUser.confirm();
    await this.record.expectMessage(id, 'User record deactivated');
    await this.record.expectRecord(user, id, 'Inactive');
    log.info(`User record ${id} deactivated`);
    await this.users.findAndOpen(user, 'Inactive');
    await this.record.expectRecord(user, id, 'Inactive');
    await this.record.expectNoGroups();
    await this.record.openDetails();
    await this.record.expectRecord(user, id, 'Inactive');
    await this.record.startReactivation();
    await this.reactivateUser.expectWarning(user.fullName);
    await this.reactivateUser.confirm();
    await this.record.expectMessage(id, 'User record activated');
    await this.record.expectRecord(user, id);
    log.info(`User record ${id} reactivated`);
    await this.record.expectNoGroups();
    await this.users.findAndOpen(user);
    await this.record.expectRecord(user, id);
  }
}
