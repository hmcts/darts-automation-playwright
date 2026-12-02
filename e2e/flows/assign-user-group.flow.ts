import { type SecurityGroupDetails } from '../data/security-group';
import { type NewUserDetails } from '../data/user';
import { type AdminUsersPage } from '../pages/admin/users.page';
import { type AdminUserRecordPage } from '../pages/admin/user-record.page';
import { type AdminAssignGroupsPage } from '../pages/admin/assign-groups.page';
import { createLogger } from '../support/logger';

const log = createLogger('assign-user-group');

export class AssignUserGroupFlow {
  constructor(
    private readonly users: AdminUsersPage,
    private readonly record: AdminUserRecordPage,
    private readonly assignGroups: AdminAssignGroupsPage,
  ) {}

  async assign(group: SecurityGroupDetails, id: number): Promise<void> {
    await this.record.openGroups();
    await this.record.groups.expectEmpty();
    await this.record.groups.startAssignment();
    await this.assignGroups.expectReady();
    await this.assignGroups.select(group);
    await this.assignGroups.confirmAssignment();
    await this.record.expectMessage(id, 'Assigned 1 group');
    await this.record.expectGroup(group, id);
    log.info(`Group ${group.name} assigned to user record ${id}`);
  }

  async assignAndReopen(
    user: NewUserDetails,
    group: SecurityGroupDetails,
    id: number,
  ): Promise<void> {
    await this.assign(group, id);
    await this.users.findAndOpen(user);
    await this.record.expectRecord(user, id);
    await this.record.openGroups();
  }
}
