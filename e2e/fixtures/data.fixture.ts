import { expect, mergeTests, type TestInfo } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { test as serviceTest } from './services.fixture';
import { test as pageTest } from './pages.fixture';
import { planAudio } from '../data/factories/audio';
import { type HearingWithAudio } from '../data/models/audio';
import { newCaseData } from '../data/factories/case';
import { type CreatedHearing, type TestCaseData } from '../data/models/case';
import { type CaseService } from '../services/case.service';
import { type AudioService } from '../services/audio.service';
import { type CourthouseService } from '../services/courthouse.service';
import { requireCaseCreationTarget } from '../services/case.service';
import { readInboundStorageUrl } from '../services/audio.service';
import { createLogger } from '../support/logger';

const log = createLogger('setup');

/**
 * Plans unique case/courtroom values and records them before the first write.
 * This preserves enough information to investigate partially completed setup.
 */
async function planCaseSetup(
  courthouses: CourthouseService,
  testInfo: TestInfo,
): Promise<TestCaseData> {
  const courthouse = await courthouses.get(
    process.env.E2E_DATA_COURTHOUSE?.trim() || 'HARROW CROWN COURT',
  );
  // A unique courtroom prevents audio/event linking from crossing between test runs.
  const data = newCaseData(
    courthouse,
    `PW-${randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase()}`,
  );
  // Capture identifiers before writing, including when case/event setup partially fails.
  await testInfo.attach('case-setup-identifiers', {
    body: JSON.stringify({
      ...data,
      cleanup: 'Retained in PR database; scoped cleanup not available',
    }),
    contentType: 'application/json',
  });
  return data;
}

/** Creates the case and actual hearing, then reads back their identifiers. */
async function createCaseWithHearing(
  cases: CaseService,
  data: TestCaseData,
  testInfo: TestInfo,
): Promise<CreatedHearing> {
  const createdCase = await cases.create(data);
  log.debug(`Created case ${createdCase.id} (${createdCase.number})`);
  await testInfo.attach('created-case', {
    body: JSON.stringify(createdCase),
    contentType: 'application/json',
  });
  // Case details are available only after at least one actual hearing exists.
  await cases.createHearing(data);
  expect(await cases.get(createdCase.id)).toEqual({
    id: createdCase.id,
    number: createdCase.number,
    defendants: [createdCase.defendant],
  });
  const hearingId = await cases.getHearingId(createdCase);
  log.info(`Case ${createdCase.id} and hearing ${hearingId} ready`);
  return { ...createdCase, hearingId };
}

/**
 * Uploads the sample, registers its metadata and waits for the hearing association.
 * Attaches non-secret identifiers before/after setup; the SAS is never attached.
 * Returns the recording interval and identifiers consumed by the transcript flow.
 */
async function prepareHearingAudio(
  audio: AudioService,
  createdCase: CreatedHearing,
  testInfo: TestInfo,
): Promise<HearingWithAudio> {
  log.debug(`Preparing audio for hearing ${createdCase.hearingId}`);
  const sasUrl = readInboundStorageUrl();
  const bytes = await audio.sample();
  const plan = planAudio(createdCase, bytes);
  await testInfo.attach('audio-setup-identifiers', {
    body: JSON.stringify({ caseId: createdCase.id, ...plan }),
    contentType: 'application/json',
  });
  await audio.upload(bytes, plan, sasUrl);
  await audio.register(createdCase, plan);
  const hearingId = createdCase.hearingId;
  const mediaId = await audio.waitForMetadata(hearingId, plan);
  log.info(`Audio ${mediaId} ready for hearing ${hearingId}`);
  await testInfo.attach('created-audio', {
    body: JSON.stringify({ caseId: createdCase.id, hearingId, mediaId, ...plan }),
    contentType: 'application/json',
  });
  return { courtCase: createdCase, hearingId, mediaId, ...plan };
}

/**
 * Prepares independent case, hearing and audio data for each test that requests it.
 * Factories generate values and services create the records. Case setup first
 * opens search to check the UI session before writing data. Setup identifiers are
 * attached to reports; records are retained because scoped cleanup is unavailable.
 * Specs import the composed test from support/test-context.ts rather than this module.
 */
export const test = mergeTests(serviceTest, pageTest).extend<{
  /** Creates a unique case and actual hearing after checking the portal session. */
  createdCase: CreatedHearing;
  /** Adds interpreter use so the automation account can find the case in search. */
  caseWithInterpreter: CreatedHearing;
  /** Adds uploaded/linked sample audio to this test's independently created hearing. */
  hearingWithAudio: HearingWithAudio;
}>({
  createdCase: async ({ cases, courthouses, caseSearch, baseURL }, use, testInfo) => {
    log.debug('Preparing a unique case and actual hearing');
    requireCaseCreationTarget(baseURL, process.env.DARTS_API);
    // Check the UI session before creating records that will remain in the PR database.
    await caseSearch.open();
    const data = await planCaseSetup(courthouses, testInfo);
    await use(await createCaseWithHearing(cases, data, testInfo));
    // Never bulk-clean shared data; scoped teardown is unavailable.
  },
  caseWithInterpreter: async ({ cases, createdCase }, use) => {
    log.debug(`Recording interpreter use for case ${createdCase.id}`);
    await cases.recordInterpreterUse(createdCase);
    await use(createdCase);
  },
  hearingWithAudio: async ({ audio, createdCase }, use, testInfo) => {
    await use(await prepareHearingAudio(audio, createdCase, testInfo));
  },
});
