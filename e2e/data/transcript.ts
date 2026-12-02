export type TranscriptRequestType = 'Court Log' | 'Sentencing remarks' | 'Specified Times';

export interface TranscriptRequestOptions {
  type: TranscriptRequestType;
  urgency: string;
}

export interface TranscriptRequestDetails extends TranscriptRequestOptions {
  caseNumber: string;
  interval?: { startTime: string; endTime: string };
}
