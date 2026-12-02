import { expect, type Locator, type Page } from '@playwright/test';
import { type NewUserDetails } from '../data/user';
import { LoadingIndicator } from './loading-indicator';

export class UserDetailsForm {
  private readonly form: Locator;
  private readonly fullName: Locator;
  private readonly email: Locator;
  private readonly description: Locator;
  private readonly loading: LoadingIndicator;

  constructor(page: Page) {
    const root = page.locator('app-create-update-user-form');
    this.form = root.locator('form');
    this.fullName = root.getByLabel('Full name', { exact: true });
    this.email = root.getByLabel('Email', { exact: true });
    this.description = root.getByLabel('Description (optional)', { exact: true });
    this.loading = new LoadingIndicator(page);
  }

  async fill(user: NewUserDetails): Promise<void> {
    await this.fullName.fill(user.fullName);
    await this.email.fill(user.email);
    await this.description.fill(user.description);
    await this.expectValid();
  }

  async expectValues(user: NewUserDetails): Promise<void> {
    await expect(this.fullName).toHaveValue(user.fullName);
    await expect(this.email).toHaveValue(user.email);
    await expect(this.description).toHaveValue(user.description);
  }

  async expectValid(): Promise<void> {
    // Continue/Save ignores submissions while asynchronous email validation is pending.
    await expect(this.form).toHaveClass(/\bng-valid\b/, { timeout: 30_000 });
    await this.loading.expectFinished();
  }
}
