import { expect, type Locator, type Page } from '@playwright/test';
import { type NewUserDetails, type UserStatus } from '../../data/user';
import { LoadingIndicator } from '../../components/loading-indicator';
import { PortalNavigation } from '../../components/portal-navigation';
import { createLogger } from '../../support/logger';

const log = createLogger('admin-users');

export class AdminUsersPage {
  private readonly heading: Locator;
  private readonly emailInput: Locator;
  private readonly statusRadio: (status: UserStatus) => Locator;
  private readonly searchButton: Locator;
  private readonly createButton: Locator;
  private readonly rows: Locator;
  private readonly cellByName: (name: string) => Locator;
  private readonly loading: LoadingIndicator;
  private readonly navigation: PortalNavigation;

  constructor(private readonly page: Page) {
    const form = page.locator('app-user-search-form');
    this.heading = page.getByRole('heading', { name: 'Search for user', exact: true });
    this.emailInput = form.getByLabel('Email', { exact: true });
    this.statusRadio = (status) =>
      form.getByRole('radio', { name: `${status} users`, exact: true });
    this.searchButton = form.getByRole('button', { name: 'Search', exact: true });
    this.createButton = page.getByRole('button', { name: 'Create new user', exact: true });
    this.rows = page.locator('#search-results').getByRole('row');
    this.cellByName = (name) => page.getByRole('cell', { name, exact: true });
    this.loading = new LoadingIndicator(page);
    this.navigation = new PortalNavigation(page);
  }

  async open(): Promise<void> {
    log.debug('Switch to the Admin Portal and open Users');
    await this.page.goto('/search');
    await this.navigation.switchToAdmin();
    await this.expectAdminPortal();
    await this.openSearch();
  }

  async openSearch(): Promise<void> {
    await this.navigation.openUsers();
    await this.expectReady();
  }

  async startCreation(): Promise<void> {
    await this.createButton.click();
  }

  async findAndOpen(user: NewUserDetails, status: UserStatus = 'Active'): Promise<void> {
    log.debug(`Find the test-owned user among ${status.toLowerCase()} users`);
    await this.openSearch();
    await this.emailInput.fill(user.email);
    await this.statusRadio(status).check();
    await this.searchButton.click();
    await this.expectResult(user, status);
    await this.resultRow(user.email).getByRole('link', { name: 'View', exact: true }).click();
  }

  private resultRow(email: string): Locator {
    return this.rows.filter({ has: this.cellByName(email) });
  }

  async expectReady(): Promise<void> {
    await expect(this.heading).toBeVisible();
    await this.loading.expectFinished();
  }

  private async expectAdminPortal(): Promise<void> {
    await expect(this.page).toHaveURL(
      (url) => url.pathname === '/admin' || url.pathname.startsWith('/admin/'),
    );
  }

  private async expectResult(user: NewUserDetails, status: UserStatus): Promise<void> {
    const row = this.resultRow(user.email);
    await expect(row).toHaveCount(1);
    await this.loading.expectFinished();
    await expect(row.getByRole('cell', { name: user.fullName, exact: true })).toBeVisible();
    await expect(row.getByRole('cell', { name: status, exact: true })).toBeVisible();
  }
}
