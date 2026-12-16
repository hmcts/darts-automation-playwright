export type TranscriptRequestType = 'Sentencing remarks';

export interface TranscriptRequestOptions {
  type: TranscriptRequestType;
  urgency: string;
}

export interface TranscriptRequestDetails extends TranscriptRequestOptions {
  caseNumber: string;
}

/** Identifies a submitted request and its owning case/hearing for report attachments. */
export interface SubmittedRequest {
  caseId: number;
  hearingId: number;
  transcriptionId: number;
}
