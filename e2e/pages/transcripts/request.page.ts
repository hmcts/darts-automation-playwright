import { expect, type Locator, type Page } from '@playwright/test';
import { type TranscriptRequestType } from '../../data/transcript';
import { createLogger } from '../../support/logger';

const log = createLogger('transcript-request');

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

  async selectRequest(type: TranscriptRequestType, urgency: string): Promise<void> {
    log.debug('Select transcript type and urgency');
    await this.requestTypeSelect.selectOption({ label: type });
    await this.urgencySelect.selectOption({ label: urgency });
    await this.continueButton.click();
  }

  private audioIntervalRow(startTime: string, endTime: string): Locator {
    return this.audioRows
      .filter({ has: this.cellByName(startTime) })
      .filter({ has: this.cellByName(endTime) });
  }

  async expectAudioInterval(startTime: string, endTime: string): Promise<void> {
    log.debug('Verify the available audio interval');
    await expect(this.audioIntervalRow(startTime, endTime)).toBeVisible();
  }
}
