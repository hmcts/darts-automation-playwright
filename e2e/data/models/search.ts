export type HearingDateCriteria =
  { specific: string; from?: never; to?: never } | { specific?: never; from: string; to: string };

export interface CaseSearchCriteria {
  caseNumber?: string;
  courthouse?: string;
  courtroom?: string;
  keywords?: string;
  judge?: string;
  defendant?: string;
  hearingDate?: HearingDateCriteria;
}

export interface CaseSearchResult {
  caseNumber: string;
  courthouse: string;
  courtrooms: string;
  judges: string;
  defendants: string;
}

export interface CaseSearchResults {
  cases: CaseSearchResult[];
}
