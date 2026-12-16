import { test as base } from '@playwright/test';
import { DartsApiClient } from '../services/darts-api-client';
import { CaseService } from '../services/case.service';
import { AudioService } from '../services/audio.service';
import { CourthouseService } from '../services/courthouse.service';
import { readApiSettings } from '../setup/api-settings';

/**
 * Supplies an authenticated API client and focused domain services on demand.
 * These fixtures are test-scoped and support data preparation; they do not create
 * browser sessions or perform journey assertions. Specs consume these through
 * the shared support/test-context.ts entry rather than importing this module directly.
 */
export const test = base.extend<{
  /** Authenticates once per requesting test using the functional-test API identity. */
  api: DartsApiClient;
  /** Creates and retrieves case/hearing records and records interpreter use. */
  cases: CaseService;
  /** Reads the sample, uploads it and registers/polls linked audio metadata. */
  audio: AudioService;
  /** Looks up existing courthouse reference data for the selected setup target. */
  courthouses: CourthouseService;
}>({
  // Node fetch keeps token exchanges and bearer headers out of Playwright traces.
  // eslint-disable-next-line no-empty-pattern
  api: async ({}, use) => {
    await use(await DartsApiClient.authenticate(readApiSettings()));
  },
  cases: async ({ api }, use) => {
    await use(new CaseService(api));
  },
  audio: async ({ api }, use) => {
    await use(new AudioService(api));
  },
  courthouses: async ({ api }, use) => {
    await use(new CourthouseService(api));
  },
});
