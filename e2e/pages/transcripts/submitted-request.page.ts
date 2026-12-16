import { expect, type Locator, type Page } from '@playwright/test';
import { createLogger } from '../../support/logger';

const log = createLogger('transcript-submitted');

/**
 * Owns the Transcript request submitted screen. Reads the reference from the
 * visible confirmation panel so the flow can retain it for reporting, then
 * provides navigation back to the hearing. No submission API response is needed.
 */
export class TranscriptSubmittedPage {
  private readonly heading: Locator;
  private readonly confirmationBody: Locator;
  private readonly reference: Locator;
  private readonly returnLink: Locator;

  constructor(page: Page) {
    const panel = page.locator('.govuk-panel--confirmation');
    this.heading = panel.getByRole('heading', {
      name: 'Transcript request submitted',
      exact: true,
    });
    this.confirmationBody = panel.locator('.govuk-panel__body');
    this.reference = this.confirmationBody.locator('strong');
    this.returnLink = page.getByRole('link', { name: 'Return to hearing date', exact: true });
  }

  /**
   * Waits for UI confirmation and reads the request reference from its panel.
   * @returns The displayed request ID as a positive, safe integer.
   * @throws If the displayed reference is missing, non-numeric or outside that range.
   */
  async getRequestId(): Promise<number> {
    log.debug('Read the submitted request ID from the confirmation panel');
    await this.expectSubmitted();
    const id = Number((await this.reference.innerText()).trim());
    if (!Number.isSafeInteger(id) || id <= 0) {
      throw new Error(
        'The submission confirmation must display a positive, safe integer request ID.',
      );
    }
    return id;
  }

  /** Returns to the hearing; the flow verifies that the expected hearing opens. */
  async returnToHearing(): Promise<void> {
    log.debug('Return to the hearing from submission confirmation');
    await this.returnLink.click();
  }

  /** Checks the success heading and labelled numeric reference inside the confirmation panel. */
  async expectSubmitted(): Promise<void> {
    log.debug('Verify transcript submission confirmation');
    await expect(this.heading).toBeVisible();
    await expect(this.confirmationBody).toContainText('Your request ID');
    await expect(this.reference).toHaveText(/^\s*\d+\s*$/);
  }
}
