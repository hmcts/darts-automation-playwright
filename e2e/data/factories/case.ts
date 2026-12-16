import { randomInt, randomUUID } from 'node:crypto';

import { type TestCaseData } from '../models/case';

/**
 * Generates synthetic case and hearing-event values for independent test setup.
 * This factory only returns data; the fixture and case service create the records
 * and supply their API-generated case and hearing IDs afterwards.
 *
 * Each call generates a UUID-derived case number, defendant and judge names,
 * a fresh message UUID, the current UTC timestamp and a numeric source event ID.
 * The case number fits the events API's 25-character limit; the event ID is a
 * positive signed 32-bit integer represented as a string for the API contract.
 *
 * @param courthouse Existing courthouse's API name and user-facing display name.
 * @param courtroom Test-owned courtroom name, supplied by the fixture to isolate
 * hearing, event and audio associations between tests and runs.
 * @returns TestCaseData containing the supplied court details and generated values,
 * ready for case creation and hearing-start event setup.
 */
export function newCaseData(
  courthouse: { name: string; displayName: string },
  courtroom: string,
): TestCaseData {
  const id = randomUUID().replaceAll('-', '').toUpperCase();
  return {
    // /events limits case_numbers to 25 characters, even though /cases/addCase accepts more.
    number: `PW-${id.slice(0, 22)}`,
    courthouse: courthouse.name,
    courthouseDisplayName: courthouse.displayName,
    courtroom,
    defendant: `PW defendant ${id.slice(0, 12)}`,
    judge: `PW JUDGE ${id.slice(0, 12)}`,
    timestamp: new Date().toISOString(),
    messageId: randomUUID(),
    // The API stores source event IDs as signed 32-bit integers, despite its string contract.
    eventId: String(randomInt(1, 2_147_483_647)),
  };
}
