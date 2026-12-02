import { expect, type Locator, type Page } from '@playwright/test';
import { type NewUserDetails } from '../../data/user';
import { UserDetailsForm } from '../../components/user-details-form';

export class AdminEditUserPage {
  private readonly heading: Locator;
  private readonly saveButton: Locator;
  private readonly form: UserDetailsForm;

  constructor(page: Page) {
    this.heading = page.locator('app-edit-user').getByRole('heading');
    this.saveButton = page
      .locator('app-create-update-user-form')
      .getByRole('button', { name: 'Save changes', exact: true });
    this.form = new UserDetailsForm(page);
  }

  async changeAndSave(user: NewUserDetails): Promise<void> {
    await this.form.fill(user);
    await this.saveButton.click();
  }

  async expectDetails(user: NewUserDetails): Promise<void> {
    await expect(this.heading).toContainText('Edit user record');
    await this.form.expectValues(user);
  }
}
