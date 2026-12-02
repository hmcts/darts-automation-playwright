import { expect, type Locator, type Page, type Response } from '@playwright/test';
import { type TranscriptRequestDetails } from '../../data/transcript';
import { createLogger } from '../../support/logger';

const log = createLogger('transcript-confirmation');

export class TranscriptConfirmationPage {
  private readonly heading: Locator;
  private readonly summaryFields: Locator;
  private readonly authorisationCheckbox: Locator;
  private readonly submitButton: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', {
      name: 'Check and confirm your transcript request',
      exact: true,
    });
    this.summaryFields = page.getByRole('definition');
    this.authorisationCheckbox = page.locator('#authorisation');
    this.submitButton = page.getByRole('button', { name: 'Submit request', exact: true });
  }

  async submit(): Promise<number> {
    log.debug('Confirm judge authorisation and submit the request');
    await this.authorisationCheckbox.check();
    const submitted = this.page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === '/api/transcriptions' &&
        response.request().method() === 'POST',
    );
    await this.submitButton.click();
    return this.expectSubmissionAccepted(await submitted);
  }

  private summaryValue(value: string): Locator {
    return this.summaryFields.filter({ hasText: value });
  }

  async expectDetails(expected: TranscriptRequestDetails): Promise<void> {
    log.debug('Verify the request summary');
    await expect(this.heading).toBeVisible();
    for (const value of [expected.caseNumber, expected.type, expected.urgency]) {
      await expect(this.summaryValue(value)).toHaveText(value);
    }
    if (expected.interval) {
      const { startTime, endTime } = expected.interval;
      await expect(this.summaryValue(`Start time ${startTime}`)).toHaveText(
        `Start time ${startTime} - End time ${endTime}`,
      );
    }
  }

  private async expectSubmissionAccepted(response: Response): Promise<number> {
    expect(response.status(), 'UI transcript submission must succeed').toBe(200);
    const payload: unknown = await response.json();
    if (
      typeof payload !== 'object' ||
      payload === null ||
      !('transcription_id' in payload) ||
      typeof payload.transcription_id !== 'number' ||
      !Number.isSafeInteger(payload.transcription_id) ||
      payload.transcription_id <= 0
    ) {
      throw new Error('Transcript submission returned no valid transcription_id.');
    }
    return payload.transcription_id;
  }
}
