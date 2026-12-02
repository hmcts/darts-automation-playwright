import { expect, type Locator, type Page } from '@playwright/test';

export class LoadingIndicator {
  private readonly spinners: Locator;

  constructor(page: Page) {
    this.spinners = page.locator('app-loading:visible');
  }

  async expectFinished(): Promise<void> {
    await expect(this.spinners).toHaveCount(0, { timeout: 30_000 });
  }
}
