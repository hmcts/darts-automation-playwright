export interface TestCaseData {
  number: string;
  courthouse: string;
  courthouseDisplayName: string;
  courtroom: string;
  defendant: string;
  judge: string;
  timestamp: string;
  messageId: string;
  eventId: string;
}

export interface CreatedCase extends TestCaseData {
  id: number;
}

export interface CreatedHearing extends CreatedCase {
  hearingId: number;
}

/** Case identity and displayed values checked on the case-details screen. */
export interface ExpectedCaseDetails {
  id: number;
  number: string;
  defendant: string;
}

/** Labelled court details checked on the hearing screen, without setup-only fields. */
export interface ExpectedHearingDetails {
  courthouseDisplayName: string;
  courtroom: string;
}
