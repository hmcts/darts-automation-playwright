import { mergeTests } from '@playwright/test';
import { test as authTest } from '../fixtures/auth.fixture';
import { test as dataTest } from '../fixtures/data.fixture';
import { createLogger } from './logger';

/**
 * Shared entry point for the standalone journey specs.
 * Combines authentication, services, pages/flows and prepared-data fixtures, and
 * adds automatic scenario logging. Import test and expect from this module.
 * Composition does not make fixtures global or eager: requested data/pages are
 * test-scoped, while authentication is reused within each worker and user.
 */
export const test = mergeTests(authTest, dataTest).extend<{ scenarioLog: void }>({
  scenarioLog: [
    // eslint-disable-next-line no-empty-pattern
    async ({}, use, testInfo) => {
      const scenario = createLogger('scenario');
      const started = Date.now();
      scenario.info(`Started: ${testInfo.title}`);
      try {
        await use();
      } finally {
        scenario.info(`Finished: ${testInfo.status ?? 'unknown'} (${Date.now() - started}ms)`);
      }
    },
    { auto: true },
  ],
});

export { expect } from '@playwright/test';
