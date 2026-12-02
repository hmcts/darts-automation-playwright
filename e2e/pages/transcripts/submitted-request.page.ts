import { expect, type Locator, type Page } from '@playwright/test';

export class TranscriptSubmittedPage {
  private readonly heading: Locator;
  private readonly reference: (id: number) => Locator;
  private readonly returnLink: Locator;

  constructor(page: Page) {
    this.heading = page.getByRole('heading', { name: 'Transcript request submitted', exact: true });
    this.reference = (id) => page.getByText(String(id), { exact: true });
    this.returnLink = page.getByRole('link', { name: 'Return to hearing date', exact: true });
  }

  async returnToHearing(): Promise<void> {
    await this.returnLink.click();
  }

  async expectSubmitted(id: number): Promise<void> {
    await expect(this.heading).toBeVisible();
    await expect(this.reference(id)).toBeVisible();
  }
}
