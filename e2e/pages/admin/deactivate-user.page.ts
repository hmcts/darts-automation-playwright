import { expect, type Locator, type Page } from '@playwright/test';
import { LoadingIndicator } from '../../components/loading-indicator';

export class AdminDeactivateUserPage {
  private readonly heading: (name: string) => Locator;
  private readonly warning: Locator;
  private readonly confirmButton: Locator;
  private readonly loading: LoadingIndicator;

  constructor(page: Page) {
    const confirmation = page.locator('app-deactivate-user');
    this.heading = (name) =>
      confirmation.getByRole('heading', { name: `Deactivate user ${name}`, exact: true });
    this.warning = confirmation.getByText(
      'Deactivating this user will remove their access to DARTS.',
      { exact: true },
    );
    this.confirmButton = confirmation.getByRole('button', { name: 'Deactivate user', exact: true });
    this.loading = new LoadingIndicator(page);
  }

  async confirm(): Promise<void> {
    await this.confirmButton.click();
  }

  async expectWarning(name: string): Promise<void> {
    await expect(this.heading(name)).toBeVisible();
    await expect(this.warning).toBeVisible();
    await this.loading.expectFinished();
  }
}
