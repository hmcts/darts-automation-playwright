import { expect, type Locator, type Page } from '@playwright/test';
import { type SecurityGroupDetails } from '../data/security-group';
import { LoadingIndicator } from './loading-indicator';

export class UserGroupsPanel {
  private readonly panel: Locator;
  private readonly assignButton: Locator;
  private readonly emptyMessage: Locator;
  private readonly rows: Locator;
  private readonly bodyRows: Locator;
  private readonly cellByName: (name: string) => Locator;
  private readonly loading: LoadingIndicator;

  constructor(page: Page) {
    this.panel = page.locator('app-user-groups');
    this.assignButton = this.panel.getByRole('button', { name: 'Assign groups', exact: true });
    this.emptyMessage = this.panel.getByText('This user is not a member of any groups.', {
      exact: true,
    });
    const table = this.panel.getByRole('table', { name: 'Groups assigned to user', exact: true });
    this.rows = table.getByRole('row');
    this.bodyRows = table.locator('tbody').getByRole('row');
    this.cellByName = (name) => page.getByRole('cell', { name, exact: true });
    this.loading = new LoadingIndicator(page);
  }

  async startAssignment(): Promise<void> {
    await this.assignButton.click();
  }

  private groupRow(name: string): Locator {
    return this.rows.filter({ has: this.cellByName(name) });
  }

  async expectReady(): Promise<void> {
    await expect(this.panel).toBeVisible();
    await this.loading.expectFinished();
  }

  async expectEmpty(): Promise<void> {
    await expect(this.emptyMessage).toBeVisible();
  }

  async expectSingleGroup(group: SecurityGroupDetails): Promise<void> {
    const row = this.groupRow(group.name);
    await expect(row).toHaveCount(1);
    await expect(row.getByRole('cell', { name: group.role, exact: true })).toBeVisible();
    await expect(this.bodyRows).toHaveCount(1);
  }
}
