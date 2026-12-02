import { type HearingWithAudio } from '../data/audio';
import { type CasePage } from '../pages/cases/case.page';
import { type HearingPage } from '../pages/cases/hearing.page';
import { type TranscriptRequestPage } from '../pages/transcripts/request.page';
import { type TranscriptTimesPage } from '../pages/transcripts/request-times.page';
import { type TranscriptConfirmationPage } from '../pages/transcripts/confirm-request.page';
import { type TranscriptSubmittedPage } from '../pages/transcripts/submitted-request.page';
import { type TranscriptRequestOptions } from '../data/transcript';
import { createLogger } from '../support/logger';

const log = createLogger('transcript-request');

interface SubmittedRequest {
  caseId: number;
  hearingId: number;
  transcriptionId: number;
}

export class TranscriptRequestFlow {
  private readonly requests: SubmittedRequest[] = [];

  constructor(
    private readonly casePage: CasePage,
    private readonly hearingPage: HearingPage,
    private readonly transcriptRequest: TranscriptRequestPage,
    private readonly times: TranscriptTimesPage,
    private readonly confirmation: TranscriptConfirmationPage,
    private readonly submitted: TranscriptSubmittedPage,
  ) {}

  get submittedRequests(): readonly SubmittedRequest[] {
    return this.requests;
  }

  async submit(hearing: HearingWithAudio, options: TranscriptRequestOptions): Promise<void> {
    const { courtCase, hearingId, startTime, endTime } = hearing;
    log.debug(`Starting ${options.type} request for hearing ${hearingId}`);
    await this.casePage.open(courtCase.id);
    await this.casePage.openHearing(courtCase.courtroom);
    await this.hearingPage.expectHearing(courtCase.id, hearingId);
    await this.hearingPage.openTranscripts();
    await this.hearingPage.requestTranscript();

    await this.transcriptRequest.expectAudioInterval(startTime, endTime);
    await this.transcriptRequest.selectRequest(options.type, options.urgency);
    if (options.type !== 'Sentencing remarks') {
      await this.times.expectReady();
      if (options.type === 'Court Log') {
        await this.times.selectInterval(startTime, endTime);
      } else {
        await this.times.selectIntervalFromEvents(startTime, endTime);
      }
    }
    await this.confirmation.expectDetails({
      caseNumber: courtCase.number,
      ...options,
      ...(options.type === 'Sentencing remarks' ? {} : { interval: { startTime, endTime } }),
    });

    const requestId = await this.confirmation.submit();
    this.requests.push({ caseId: courtCase.id, hearingId, transcriptionId: requestId });
    log.info(`Transcript request ${requestId} submitted for hearing ${hearingId}`);
    await this.submitted.expectSubmitted(requestId);
    await this.submitted.returnToHearing();
    await this.hearingPage.expectHearing(courtCase.id, hearingId);
    log.debug('Transcript-request flow completed; returned to hearing');
  }
}
