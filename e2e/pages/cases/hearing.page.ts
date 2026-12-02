import { createLogger } from '../../support/logger';
import { expect, type Locator, type Page } from '@playwright/test';
import { type CreatedCase } from '../../data/case';

const log = createLogger('hearing');

export class HearingPage {
  private readonly transcriptsLink: Locator;
  private readonly hearingDetails: Locator;
  private readonly eventCell: (name: string) => Locator;
  private readonly requestTranscriptButton: Locator;
  private readonly transcriptsHeading: Locator;
  private readonly transcriptRows: Locator;
  private readonly cellByName: (name: string) => Locator;

  constructor(private readonly page: Page) {
    this.transcriptsLink = page
      .getByRole('navigation', { name: 'Sub navigation', exact: true })
      .getByRole('link', { name: /^Transcripts/ });
    this.hearingDetails = page.locator('app-hearing-file');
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

  async openTranscripts(): Promise<void> {
    log.debug('Open hearing transcripts');
    await this.transcriptsLink.click();
  }

  async requestTranscript(): Promise<void> {
    log.debug('Start a transcript request');
    await this.requestTranscriptButton.click();
  }

  private transcriptRow(type: string): Locator {
    return this.transcriptRows.filter({ has: this.cellByName(type) });
  }

  async expectHearing(caseId: number, hearingId: number): Promise<void> {
    log.debug('Verify the selected hearing');
    await expect(this.page).toHaveURL(
      (url) => url.pathname === `/case/${caseId}/hearing/${hearingId}`,
    );
  }

  async expectDetails(expected: CreatedCase): Promise<void> {
    log.debug('Verify hearing details');
    // hearing-file.component.html owns the hearing's courthouse/courtroom details.
    const details = this.hearingDetails;
    await expect(details.getByText(expected.courthouseDisplayName, { exact: true })).toBeVisible();
    await expect(details.getByText(expected.courtroom, { exact: true })).toBeVisible();
  }

  async expectEvent(text: string): Promise<void> {
    log.debug('Verify the expected court event');
    await expect(this.eventCell(text)).toBeVisible();
  }

  async expectTranscriptRequest(type: string, status: string): Promise<void> {
    log.debug('Verify the transcript request and status');
    await expect(this.transcriptsHeading).toBeVisible();
    const request = this.transcriptRow(type);
    await expect(request).toHaveCount(1);
    await expect(request.getByRole('cell', { name: status, exact: true })).toBeVisible();
  }
}
