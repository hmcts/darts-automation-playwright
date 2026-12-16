import { expect } from '@playwright/test';
import { type CreatedHearing } from '../data/models/case';
import { type CaseSearchPage } from '../pages/cases/case-search.page';
import { type CasePage } from '../pages/cases/case.page';
import { createLogger } from '../support/logger';

const log = createLogger('case-search');

/**
 * Finds the prepared case through the UI, checks its result/details and opens its hearing.
 * Requires an authenticated search screen and a case with an actual hearing that
 * is visible to the selected user; the fixture establishes these preconditions.
 *
 * Leaves the browser on hearing details. The calling spec checks the hearing's
 * identity, displayed court details and expected event. This stateless flow does
 * not create data or own browser/session lifecycle.
 *
 * @param caseSearch Search page and its fluent search component.
 * @param casePage Case-details page used to verify and open the matching record.
 * @param courtCase Prepared case/hearing values used for search and comparison.
 * @returns Resolves after opening the matching courtroom's hearing.
 */
export async function findCaseAndOpenHearing(
  caseSearch: CaseSearchPage,
  casePage: CasePage,
  courtCase: CreatedHearing,
): Promise<void> {
  log.debug(`Finding case ${courtCase.id} and opening hearing ${courtCase.hearingId}`);
  const search = caseSearch.form.withCriteria({ caseNumber: courtCase.number });
  await search.build();
  const results = await search.search();
  expect(results.cases).toHaveLength(1);
  expect(results.cases[0]).toMatchObject({
    caseNumber: courtCase.number,
    courthouse: courtCase.courthouseDisplayName,
    courtrooms: courtCase.courtroom,
    defendants: courtCase.defendant,
  });
  await caseSearch.openCase(courtCase.number);
  await casePage.expectCaseDetails(courtCase);
  await casePage.openHearing(courtCase.courtroom);
  log.debug('Case-search flow completed');
}
