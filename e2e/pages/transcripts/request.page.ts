import { expect, type Locator, type Page } from '@playwright/test';
import { type TranscriptRequestOptions } from '../../data/models/transcript';
import { createLogger } from '../../support/logger';

const log = createLogger('transcript-request');

/**
 * Owns the Request a new transcript options screen and its available-audio table.
 * The flow checks the prepared recording, selects request options and continues.
 * Confirmation and submission belong to their separate page objects.
 */
export class TranscriptRequestPage {
  private readonly requestTypeSelect: Locator;
  private readonly urgencySelect: Locator;
  private readonly continueButton: Locator;
  private readonly audioRows: Locator;
  private readonly cellByName: (name: string) => Locator;

  constructor(page: Page) {
    this.requestTypeSelect = page.locator('#transcription-type');
    this.urgencySelect = page.locator('#urgency');
    this.continueButton = page.getByRole('button', { name: 'Continue', exact: true });
    this.audioRows = page.locator('app-request-transcript > #audio-table').getByRole('row');
    this.cellByName = (name) => page.getByRole('cell', { name, exact: true });
  }

  /** Selects request type/urgency and continues; Sentencing Remarks opens confirmation. */
  async selectRequestAndContinue(options: TranscriptRequestOptions): Promise<void> {
    log.debug('Select transcript type and urgency');
    await this.requestTypeSelect.selectOption({ label: options.type });
    await this.urgencySelect.selectOption({ label: options.urgency });
    await this.continueButton.click();
  }

  private audioIntervalRow(startTime: string, endTime: string): Locator {
    return this.audioRows
      .filter({ has: this.cellByName(startTime) })
      .filter({ has: this.cellByName(endTime) });
  }

  /** Checks that a single available recording row shows the expected start and end times. */
  async expectAudioInterval(startTime: string, endTime: string): Promise<void> {
    log.debug('Verify the available audio interval');
    await expect(this.audioIntervalRow(startTime, endTime)).toBeVisible();
  }
}
