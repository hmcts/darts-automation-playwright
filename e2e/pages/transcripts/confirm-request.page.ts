import { expect, type Locator, type Page } from '@playwright/test';
import { type TranscriptRequestDetails } from '../../data/models/transcript';
import { createLogger } from '../../support/logger';

const log = createLogger('transcript-confirmation');

/**
 * Owns the Check and confirm screen: labelled summary values, judge-authorisation
 * confirmation and the submit action. The flow checks the summary before submitting;
 * the submitted page owns success confirmation and reading the displayed request ID.
 */
export class TranscriptConfirmationPage {
  private readonly heading: Locator;
  private readonly summaryRows: Locator;
  private readonly summaryLabel: (label: string) => Locator;
  private readonly authorisationCheckbox: Locator;
  private readonly submitButton: Locator;

  constructor(page: Page) {
    this.heading = page.getByRole('heading', {
      name: 'Check and confirm your transcript request',
      exact: true,
    });
    this.summaryRows = page.locator('app-details-table .govuk-summary-list__row');
    this.summaryLabel = (label) => page.getByText(label, { exact: true });
    this.authorisationCheckbox = page.locator('#authorisation');
    this.submitButton = page.getByRole('button', { name: 'Submit request', exact: true });
  }

  /** Confirms judge authorisation and submits once; success is checked on the next screen. */
  async submit(): Promise<void> {
    log.debug('Confirm judge authorisation and submit the request');
    await this.authorisationCheckbox.check();
    await this.submitButton.click();
  }

  private summaryValue(label: string): Locator {
    return this.summaryRows.filter({ has: this.summaryLabel(label) }).getByRole('definition');
  }

  /** Verifies each expected value under its corresponding summary label. */
  async expectDetails(expected: TranscriptRequestDetails): Promise<void> {
    log.debug('Verify the labelled request summary');
    await expect(this.heading).toBeVisible();
    await expect(this.summaryValue('Case ID')).toHaveText(expected.caseNumber);
    await expect(this.summaryValue('Request type')).toHaveText(expected.type);
    await expect(this.summaryValue('Urgency')).toHaveText(expected.urgency);
  }
}
