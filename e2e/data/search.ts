import { type CreatedHearing } from './case';

export interface SearchableHearing extends CreatedHearing {
  keywords: string;
}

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
