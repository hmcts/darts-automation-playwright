import { type CreatedCase } from './case';

export interface AudioPlan {
  storageGuid: string;
  filename: string;
  checksum: string;
  size: number;
  startedAt: string;
  endedAt: string;
  startTime: string;
  endTime: string;
}

export interface HearingWithAudio extends AudioPlan {
  courtCase: CreatedCase;
  hearingId: number;
  mediaId: number;
}
