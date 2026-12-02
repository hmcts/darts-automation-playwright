import { expect, type Locator, type Page } from '@playwright/test';
import { type SecurityGroupDetails } from '../../data/security-group';
import { LoadingIndicator } from '../../components/loading-indicator';

export class AdminAssignGroupsPage {
  private readonly heading: Locator;
  private readonly selector: Locator;
  private readonly filterInput: Locator;
  private readonly rows: Locator;
  private readonly cellByName: (name: string) => Locator;
  private readonly selectedHeading: Locator;
  private readonly assignButton: Locator;
  private readonly loading: LoadingIndicator;

  constructor(page: Page) {
    this.heading = page.getByRole('heading', { name: 'Assign groups', exact: true });
    this.selector = page.locator('app-security-group-selector');
    this.filterInput = this.selector.getByLabel('Filter by group name', { exact: true });
    this.rows = this.selector.getByRole('row');
    this.cellByName = (name) => page.getByRole('cell', { name, exact: true });
    this.selectedHeading = this.selector.getByRole('heading', {
      name: '1 groups selected',
      exact: true,
    });
    this.assignButton = this.selector.getByRole('button', {
      name: 'Assign groups (1)',
      exact: true,
    });
    this.loading = new LoadingIndicator(page);
  }

  async select(group: SecurityGroupDetails): Promise<void> {
    await this.filterInput.fill(group.name);
    await this.expectAvailable(group);
    await this.groupRow(group.name).getByRole('checkbox').check();
    await this.expectSingleSelection();
  }

  async confirmAssignment(): Promise<void> {
    await this.assignButton.click();
  }

  private groupRow(name: string): Locator {
    return this.rows.filter({ has: this.cellByName(name) });
  }

  async expectReady(): Promise<void> {
    await expect(this.heading).toBeVisible();
    await this.loading.expectFinished();
    await expect(this.selector).toBeVisible();
  }

  private async expectAvailable(group: SecurityGroupDetails): Promise<void> {
    const row = this.groupRow(group.name);
    await expect(row).toHaveCount(1);
    await expect(row.getByRole('cell', { name: group.role, exact: true })).toBeVisible();
  }

  private async expectSingleSelection(): Promise<void> {
    await expect(this.selectedHeading).toBeVisible();
  }
}
