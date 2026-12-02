import { expect, type Locator, type Page } from '@playwright/test';
import { type NewUserDetails, type UserStatus } from '../../data/user';
import { type SecurityGroupDetails } from '../../data/security-group';
import { UserGroupsPanel } from '../../components/user-groups-panel';
import { LoadingIndicator } from '../../components/loading-indicator';

export class AdminUserRecordPage {
  readonly groups: UserGroupsPanel;
  private readonly heading: (name: string) => Locator;
  private readonly definitions: Locator;
  private readonly activeStatus: Locator;
  private readonly inactiveStatus: Locator;
  private readonly message: (text: string) => Locator;
  private readonly editButton: Locator;
  private readonly deactivateButton: Locator;
  private readonly activateButton: Locator;
  private readonly groupsTab: Locator;
  private readonly detailsTab: Locator;
  private readonly loading: LoadingIndicator;

  constructor(private readonly page: Page) {
    const record = page.locator('app-user-record');
    this.heading = (name) => record.getByRole('heading', { name, exact: true });
    this.definitions = record.getByRole('definition');
    this.activeStatus = record.getByText('Active user', { exact: true });
    this.inactiveStatus = record.getByText('Inactive', { exact: true });
    this.message = (text) => page.getByText(text, { exact: true });
    this.editButton = record.getByRole('button', { name: 'Edit user', exact: true });
    this.deactivateButton = record.getByRole('button', { name: 'Deactivate user', exact: true });
    this.activateButton = record.getByRole('button', { name: 'Activate user', exact: true });
    this.groupsTab = page.locator('#groups-tab');
    this.detailsTab = page
      .getByRole('navigation', { name: 'Sub navigation', exact: true })
      .getByRole('link', { name: 'Details', exact: true });
    this.groups = new UserGroupsPanel(page);
    this.loading = new LoadingIndicator(page);
  }

  async readId(): Promise<number> {
    await expect(this.page).toHaveURL((url) => /^\/admin\/users\/[1-9]\d*$/.test(url.pathname));
    await this.loading.expectFinished();
    return Number(new URL(this.page.url()).pathname.split('/').pop());
  }

  async startEditing(): Promise<void> {
    await this.editButton.click();
  }

  async startDeactivation(): Promise<void> {
    await this.deactivateButton.click();
  }

  async startReactivation(): Promise<void> {
    await this.activateButton.click();
  }

  async openGroups(): Promise<void> {
    await this.groupsTab.click();
    await this.groups.expectReady();
  }

  async openDetails(): Promise<void> {
    await this.detailsTab.click();
    await expect(this.definitions).toHaveCount(3);
  }

  async expectRecord(
    user: NewUserDetails,
    id: number,
    status: UserStatus = 'Active',
  ): Promise<void> {
    await this.expectRoute(id);
    // Group/role reference data loads after the URL changes. Wait for actual content.
    await expect(this.heading(user.fullName)).toBeVisible({ timeout: 30_000 });
    await this.loading.expectFinished();
    for (const value of [user.fullName, user.email, user.description]) {
      await expect(this.definitions.filter({ hasText: value })).toHaveText(value);
    }
    await this.expectStatus(status);
  }

  async expectMessage(id: number, text: string): Promise<void> {
    await this.expectRoute(id);
    await this.loading.expectFinished();
    await expect(this.message(text)).toBeVisible();
  }

  async expectGroup(group: SecurityGroupDetails, id: number): Promise<void> {
    await this.expectRoute(id);
    await this.groups.expectSingleGroup(group);
    await this.expectStatus('Active');
  }

  async expectNoGroups(): Promise<void> {
    await this.openGroups();
    await this.groups.expectEmpty();
  }

  async expectStatus(status: UserStatus): Promise<void> {
    await expect(status === 'Active' ? this.activeStatus : this.inactiveStatus).toBeVisible();
  }

  private async expectRoute(id: number): Promise<void> {
    await expect(this.page).toHaveURL((url) => url.pathname === `/admin/users/${id}`);
  }
}
