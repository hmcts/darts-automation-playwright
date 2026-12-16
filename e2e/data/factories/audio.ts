import { createHash, randomUUID } from 'node:crypto';
import { DateTime } from 'luxon';
import { type CreatedCase } from '../models/case';
import { type AudioPlan } from '../models/audio';

/**
 * Generates metadata for preparing a hearing's sample audio. This factory only
 * returns data; the fixture and audio service perform the upload and registration.
 *
 * Assumes the supplied bytes are the checked-in 60-second MP2 sample; duration is
 * not measured from the file. The recording spans 10:00–10:01 Europe/London on the
 * case timestamp's local date, keeping it on that hearing day across DST changes
 * and runs near midnight. Timestamps are returned in UTC and UI times as HH:mm:ss.
 *
 * @param courtCase Created case whose timestamp determines the recording date.
 * @param bytes Sample audio bytes used to calculate the byte size and MD5 checksum.
 * @returns An AudioPlan containing a unique storage UUID and filename, checksum,
 * size, UTC start/end timestamps and corresponding local display times.
 * @throws If the case timestamp cannot be parsed as a valid date.
 */
export function planAudio(courtCase: CreatedCase, bytes: Buffer): AudioPlan {
  const start = DateTime.fromISO(courtCase.timestamp, { zone: 'utc' })
    .setZone('Europe/London')
    .startOf('day')
    .set({ hour: 10 });
  if (!start.isValid) throw new Error('Audio setup requires a valid case timestamp.');
  const end = start.plus({ minutes: 1 });
  const storageGuid = randomUUID();
  return {
    storageGuid,
    filename: `PW-${storageGuid}.mp2`,
    checksum: createHash('md5').update(bytes).digest('hex'),
    size: bytes.byteLength,
    startedAt: start.toJSDate().toISOString(),
    endedAt: end.toJSDate().toISOString(),
    startTime: start.toFormat('HH:mm:ss'),
    endTime: end.toFormat('HH:mm:ss'),
  };
}
