import { createLogger } from '../../support/logger';
import { expect, type Locator, type Page } from '@playwright/test';
import { type ExpectedHearingDetails } from '../../data/models/case';
import { type TranscriptRequestType } from '../../data/models/transcript';

const log = createLogger('hearing');

/**
 * Owns hearing details and its Events/audio and Transcripts tabs. Checks screen
 * identity, labelled court values, events and request status. Starting a request
 * leaves this screen; the transcript flow coordinates the subsequent pages.
 */
export class HearingPage {
  private readonly transcriptsLink: Locator;
  private readonly hearingHeading: Locator;
  private readonly courthouseValue: Locator;
  private readonly courtroomValue: Locator;
  private readonly eventCell: (name: string) => Locator;
  private readonly requestTranscriptButton: Locator;
  private readonly transcriptsHeading: Locator;
  private readonly transcriptRows: Locator;
  private readonly cellByName: (name: string) => Locator;

  constructor(private readonly page: Page) {
    this.transcriptsLink = page
      .getByRole('navigation', { name: 'Sub navigation', exact: true })
      .getByRole('link', { name: /^Transcripts/ });
    const details = page.locator('app-hearing-file');
    this.hearingHeading = details.getByRole('heading', { level: 1 });
    this.courthouseValue = details
      .getByRole('heading', { name: 'Courthouse', exact: true })
      .locator('xpath=following-sibling::p[1]');
    this.courtroomValue = details
      .getByRole('heading', { name: 'Courtroom', exact: true })
      .locator('xpath=following-sibling::p[1]');
    this.eventCell = (name) =>
      page.locator('#eventAudioTable').getByRole('cell', { name, exact: true });
    this.requestTranscriptButton = page.getByRole('button', {
      name: 'Request a new transcript',
      exact: true,
    });
    this.transcriptsHeading = page.getByRole('heading', {
      name: 'Transcripts for this hearing',
      exact: true,
    });
    this.transcriptRows = page
      .locator('#transcriptsTable')
      .getByRole('table', { name: 'Transcripts from this hearing', exact: true })
      .getByRole('row');
    this.cellByName = (name) => page.getByRole('cell', { name, exact: true });
  }

  /** Opens the hearing's Transcripts tab. */
  async openTranscripts(): Promise<void> {
    log.debug('Open hearing transcripts');
    await this.transcriptsLink.click();
  }

  /** Starts a new transcript request; the flow owns the next screen. */
  async requestTranscript(): Promise<void> {
    log.debug('Start a transcript request');
    await this.requestTranscriptButton.click();
  }

  private transcriptRow(type: string): Locator {
    return this.transcriptRows.filter({ has: this.cellByName(type) });
  }

  /** Checks case/hearing IDs in the URL and waits for the hearing heading to render. */
  async expectHearing(caseId: number, hearingId: number): Promise<void> {
    log.debug('Verify the selected hearing');
    await expect(this.page).toHaveURL(
      (url) => url.pathname === `/case/${caseId}/hearing/${hearingId}`,
    );
    await expect(this.hearingHeading).toBeVisible();
  }

  /** Verifies courthouse and courtroom under their respective hearing-detail labels. */
  async expectDetails(expected: ExpectedHearingDetails): Promise<void> {
    log.debug('Verify hearing details');
    await expect(this.courthouseValue).toHaveText(expected.courthouseDisplayName);
    await expect(this.courtroomValue).toHaveText(expected.courtroom);
  }

  /** Checks the exact event text in this hearing's events/audio table. */
  async expectEvent(text: string): Promise<void> {
    log.debug('Verify the expected court event');
    await expect(this.eventCell(text)).toBeVisible();
  }

  /**
   * Checks a single request of the expected type and its status on this hearing.
   * Pending rows expose no request ID/link, so this relies on the fixture creating
   * a unique hearing with just this request. The submission ID is retained separately.
   */
  async expectTranscriptRequest(type: TranscriptRequestType, status: string): Promise<void> {
    log.debug('Verify the transcript request and status');
    await expect(this.transcriptsHeading).toBeVisible();
    const request = this.transcriptRow(type);
    await expect(request).toHaveCount(1);
    await expect(request.getByRole('cell', { name: status, exact: true })).toBeVisible();
  }
}
