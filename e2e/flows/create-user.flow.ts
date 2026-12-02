import { type NewUserDetails, type CreatedUserRecord } from '../data/user';
import { type AdminUsersPage } from '../pages/admin/users.page';
import { type AdminCreateUserPage } from '../pages/admin/create-user.page';
import { type AdminCheckUserPage } from '../pages/admin/check-user.page';
import { type AdminUserRecordPage } from '../pages/admin/user-record.page';
import { createLogger } from '../support/logger';

const log = createLogger('create-user');

export class CreateUserFlow {
  constructor(
    private readonly users: AdminUsersPage,
    private readonly createUser: AdminCreateUserPage,
    private readonly review: AdminCheckUserPage,
    private readonly record: AdminUserRecordPage,
    private readonly createdUsers: CreatedUserRecord[],
  ) {}

  async create(user: NewUserDetails): Promise<number> {
    await this.users.open();
    await this.users.startCreation();
    await this.createUser.expectReady();
    await this.createUser.enterAndContinue(user);
    await this.review.expectDetails(user);
    await this.review.confirmCreation();
    const id = await this.record.readId();
    this.createdUsers.push({ id, email: user.email });
    log.info(`User record ${id} created`);
    await this.record.expectMessage(id, `User record has been created for ${user.fullName}`);
    await this.record.expectRecord(user, id);
    return id;
  }

  async createAndFind(user: NewUserDetails): Promise<number> {
    const id = await this.create(user);
    await this.users.findAndOpen(user);
    await this.record.expectRecord(user, id);
    return id;
  }
}
