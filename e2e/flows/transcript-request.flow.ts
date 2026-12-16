import { type HearingWithAudio } from '../data/models/audio';
import { type CasePage } from '../pages/cases/case.page';
import { type HearingPage } from '../pages/cases/hearing.page';
import { type TranscriptRequestPage } from '../pages/transcripts/request.page';
import { type TranscriptConfirmationPage } from '../pages/transcripts/confirm-request.page';
import { type TranscriptSubmittedPage } from '../pages/transcripts/submitted-request.page';
import { type SubmittedRequest, type TranscriptRequestOptions } from '../data/models/transcript';
import { createLogger } from '../support/logger';

const log = createLogger('transcript-request');

/**
 * Coordinates transcript submission across case, hearing and request screens.
 * Requires an authenticated user with request/courthouse access and a prepared
 * hearing with linked audio. Fixtures supply that state and the page objects.
 *
 * Checks intermediate screens and submission confirmation, then returns to the
 * same hearing. The calling spec asserts the resulting transcript-list status.
 * Submitted IDs remain available for the fixture's teardown reporting, including
 * when a later UI check fails. This flow does not prepare data or attach reports.
 */
export class TranscriptRequestFlow {
  private readonly requests: SubmittedRequest[] = [];

  constructor(
    private readonly casePage: CasePage,
    private readonly hearingPage: HearingPage,
    private readonly transcriptRequest: TranscriptRequestPage,
    private readonly confirmation: TranscriptConfirmationPage,
    private readonly submitted: TranscriptSubmittedPage,
  ) {}

  /**
   * Identifiers read from submission confirmation, recorded before returning to
   * the hearing. The page fixture attaches them during teardown, even if navigation fails.
   */
  get submittedRequests(): readonly SubmittedRequest[] {
    return this.requests;
  }

  /**
   * Opens the request, applies its options, submits and returns to hearing transcripts.
   * @param hearing Test-owned case/hearing with uploaded audio and its display interval.
   * @param options Transcript type and urgency selected through the UI.
   * @returns Resolves on the original hearing; created IDs are in submittedRequests.
   */
  async submit(hearing: HearingWithAudio, options: TranscriptRequestOptions): Promise<void> {
    log.debug(`Starting ${options.type} request for hearing ${hearing.hearingId}`);
    await this.openTranscriptRequest(hearing);
    await this.completeRequestOptions(hearing, options);
    await this.submitAndReturnToHearing(hearing);
    log.debug('Transcript-request flow completed; returned to hearing');
  }

  /** Opens the prepared hearing and starts a new request from its transcripts tab. */
  private async openTranscriptRequest(hearing: HearingWithAudio): Promise<void> {
    const { courtCase, hearingId } = hearing;
    await this.casePage.open(courtCase.id);
    await this.casePage.openHearing(courtCase.courtroom);
    await this.hearingPage.expectHearing(courtCase.id, hearingId);
    await this.hearingPage.openTranscripts();
    await this.hearingPage.requestTranscript();
  }

  /** Checks linked audio, selects the request options and verifies the confirmation summary. */
  private async completeRequestOptions(
    hearing: HearingWithAudio,
    options: TranscriptRequestOptions,
  ): Promise<void> {
    const { courtCase, startTime, endTime } = hearing;
    await this.transcriptRequest.expectAudioInterval(startTime, endTime);
    await this.transcriptRequest.selectRequestAndContinue(options);
    await this.confirmation.expectDetails({
      caseNumber: courtCase.number,
      ...options,
    });
  }

  /** Reads the UI confirmation reference, records it and returns to the original hearing. */
  private async submitAndReturnToHearing(hearing: HearingWithAudio): Promise<void> {
    const { courtCase, hearingId } = hearing;
    await this.confirmation.submit();
    const requestId = await this.submitted.getRequestId();
    this.requests.push({ caseId: courtCase.id, hearingId, transcriptionId: requestId });
    log.info(`Transcript request ${requestId} submitted for hearing ${hearingId}`);
    await this.submitted.returnToHearing();
    await this.hearingPage.expectHearing(courtCase.id, hearingId);
  }
}
