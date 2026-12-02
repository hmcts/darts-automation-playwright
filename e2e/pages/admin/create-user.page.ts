import { expect, type Locator, type Page } from '@playwright/test';
import { type NewUserDetails } from '../../data/user';
import { UserDetailsForm } from '../../components/user-details-form';
import { LoadingIndicator } from '../../components/loading-indicator';

export class AdminCreateUserPage {
  private readonly heading: Locator;
  private readonly continueButton: Locator;
  private readonly form: UserDetailsForm;
  private readonly loading: LoadingIndicator;

  constructor(page: Page) {
    this.heading = page.getByRole('heading', { name: /Enter user details$/ });
    this.continueButton = page
      .locator('app-create-update-user-form')
      .getByRole('button', { name: 'Continue', exact: true });
    this.form = new UserDetailsForm(page);
    this.loading = new LoadingIndicator(page);
  }

  async enterAndContinue(user: NewUserDetails): Promise<void> {
    await this.form.fill(user);
    await this.continueButton.click();
  }

  async expectReady(): Promise<void> {
    await expect(this.heading).toBeVisible();
    await this.loading.expectFinished();
  }
}
