import { expect, type Locator, type Page } from '@playwright/test';
import { type NewUserDetails } from '../../data/user';

export class AdminCheckUserPage {
  private readonly heading: Locator;
  private readonly definitions: Locator;
  private readonly createButton: Locator;

  constructor(page: Page) {
    this.heading = page.getByRole('heading', { name: /Check user details$/ });
    const review = page.locator('app-create-update-user-confirmation');
    this.definitions = review.getByRole('definition');
    this.createButton = review.getByRole('button', { name: 'Create user', exact: true });
  }

  async confirmCreation(): Promise<void> {
    await this.createButton.click();
  }

  async expectDetails(user: NewUserDetails): Promise<void> {
    await expect(this.heading).toBeVisible();
    for (const value of [user.fullName, user.email, user.description]) {
      await expect(this.definitions.filter({ hasText: value })).toHaveText(value);
    }
  }
}
