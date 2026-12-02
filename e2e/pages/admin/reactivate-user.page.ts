import { expect, type Locator, type Page } from '@playwright/test';

export class AdminReactivateUserPage {
  private readonly panel: Locator;
  private readonly heading: (name: string) => Locator;
  private readonly confirmButton: Locator;

  constructor(page: Page) {
    this.panel = page.locator('app-activate-user');
    this.heading = (name) =>
      this.panel.getByRole('heading', { name: `Reactivate user ${name}`, exact: true });
    this.confirmButton = this.panel.getByRole('button', { name: 'Reactivate user', exact: true });
  }

  async confirm(): Promise<void> {
    await this.confirmButton.click();
  }

  async expectWarning(name: string): Promise<void> {
    await expect(this.heading(name)).toBeVisible();
    await expect(this.panel).toContainText(
      'Reactivating this user will give them access to DARTS. They will not be able to see any data until they are added to at least one group.',
    );
  }
}
