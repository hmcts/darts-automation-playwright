import { expect, type Locator, type Page } from '@playwright/test';

export class AdminConfirmEmailChangePage {
  private readonly heading: Locator;
  private readonly previousEmail: Locator;
  private readonly newEmail: Locator;
  private readonly confirmButton: Locator;

  constructor(page: Page) {
    this.heading = page.locator('app-edit-user').getByRole('heading');
    const confirmation = page.locator('app-edit-user app-edit-email-confirmation');
    this.previousEmail = confirmation.locator('#old-email');
    this.newEmail = confirmation.locator('#new-email');
    this.confirmButton = confirmation.getByRole('button', { name: 'Yes - continue', exact: true });
  }

  async confirm(): Promise<void> {
    await this.confirmButton.click();
  }

  async expectEmails(previous: string, next: string): Promise<void> {
    await expect(this.heading).toContainText(
      'Are you sure you want to change this user’s email address?',
    );
    await expect(this.previousEmail).toContainText(previous);
    await expect(this.newEmail).toContainText(next);
  }
}
