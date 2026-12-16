import { expect, type Locator, type Page } from '@playwright/test';
import {
  type CaseSearchCriteria,
  type CaseSearchResult,
  type CaseSearchResults,
} from '../data/models/search';
import { SpecificOrRangeDatePicker } from './specific-or-range-date-picker';
import { createLogger } from '../support/logger';

const log = createLogger('case-search');
const textFieldNames = ['caseNumber', 'courtroom', 'keywords', 'judge', 'defendant'] as const;
type TextField = (typeof textFieldNames)[number];

/**
 * Builds and runs a case search through the portal UI.
 * withCriteria() stores a copy of the data without changing the screen. build()
 * clears the previous search and calls the private apply methods to fill the form.
 * search() submits it and returns the displayed results for the flow to assert.
 * Criteria, locators and form interactions live together in this component;
 * the page owns navigation to search and opening a matching case.
 *
 * @example
 * const search = caseSearch.form.withCriteria({ caseNumber: courtCase.number });
 * await search.build();
 * const results = await search.search();
 */
export class CaseSearchComponent {
  private criteria: CaseSearchCriteria = {};
  private readonly textFields: Record<TextField, Locator>;
  private readonly advancedDetails: Locator;
  private readonly advancedToggle: Locator;
  private readonly courthouseInput: Locator;
  private readonly courthouseOption: (name: string) => Locator;
  private readonly selectedCourthouse: Locator;
  private readonly removeCourthouseLinks: Locator;
  private readonly clearLink: Locator;
  private readonly searchButton: Locator;
  private readonly hearingDate: SpecificOrRangeDatePicker;
  private readonly results: Locator;
  private readonly resultRows: Locator;
  private readonly resultHeaders: Locator;

  constructor(page: Page) {
    const root = page.locator('app-case-search-form');
    this.results = page.locator('#search-results');
    this.resultHeaders = this.results.getByRole('columnheader');
    this.resultRows = this.results
      .locator('tbody tr')
      .filter({ has: page.locator('td.case_number') });
    this.textFields = {
      caseNumber: root.locator('#case_number'),
      courtroom: root.locator('#courtroom'),
      keywords: root.locator('#keywords'),
      judge: root.locator('#judge'),
      defendant: root.locator('#defendant'),
    };
    this.advancedDetails = root.locator('details');
    this.advancedToggle = root.getByText('Advanced search', { exact: true });
    this.courthouseInput = root.locator('#courthouse-autocomplete');
    this.courthouseOption = (name) => page.getByRole('option', { name, exact: true });
    this.selectedCourthouse = root.getByLabel('Courthouse name', { exact: true });
    this.removeCourthouseLinks = root
      .locator('.selected-courthouse')
      .getByRole('link', { name: 'Remove', exact: true });
    this.clearLink = root.getByRole('link', { name: 'Clear search', exact: true });
    this.searchButton = root.getByRole('button', { name: 'Search', exact: true });
    this.hearingDate = new SpecificOrRangeDatePicker(
      root.locator('app-specific-or-range-date-picker'),
    );
  }

  /** Maps displayed column labels so additional or reordered columns cannot shift result values. */
  private async resultColumnIndexes(): Promise<Record<keyof CaseSearchResult, number>> {
    const headers = (await this.resultHeaders.allTextContents()).map((header) =>
      header.replace(/\s+/g, ' ').trim(),
    );
    const column = (label: string): number => {
      const index = headers.indexOf(label);
      if (index === -1 || headers.lastIndexOf(label) !== index) {
        throw new Error(`Case-search results must have exactly one "${label}" column.`);
      }
      return index;
    };
    return {
      caseNumber: column('Case ID'),
      courthouse: column('Courthouse'),
      courtrooms: column('Courtroom'),
      judges: column('Judge(s)'),
      defendants: column('Defendant(s)'),
    };
  }

  withCriteria(criteria: CaseSearchCriteria): this {
    this.criteria = structuredClone(criteria);
    return this;
  }

  private async applyReset(): Promise<void> {
    await this.clearLink.click();
    await this.expectReset();
    await expect(this.results).toHaveCount(0);
  }

  private async applyAdvancedSearch(): Promise<void> {
    const advanced =
      this.criteria.courthouse !== undefined ||
      this.criteria.hearingDate !== undefined ||
      textFieldNames.some((name) => name !== 'caseNumber' && this.criteria[name] !== undefined);
    if (!advanced) return;
    if ((await this.advancedDetails.getAttribute('open')) === null) {
      await this.advancedToggle.click();
    }
    await this.expectAdvancedOpen();
  }

  private async applyCaseNumber(): Promise<void> {
    if (this.criteria.caseNumber === undefined) return;
    await this.textFields.caseNumber.fill(this.criteria.caseNumber);
  }

  private async applyCourthouse(): Promise<void> {
    const name = this.criteria.courthouse;
    if (name === undefined) return;
    const count = await this.removeCourthouseLinks.count();
    for (let remaining = count; remaining > 0; remaining--) {
      await this.removeCourthouseLinks.first().click();
      await expect(this.removeCourthouseLinks).toHaveCount(remaining - 1);
    }
    await this.courthouseInput.fill('');
    if (!name) return;
    // Keyboard events populate accessible-autocomplete; choose the exact suggestion.
    await this.courthouseInput.pressSequentially(name);
    await this.courthouseOption(name).click();
    await this.expectCourthouseSelected(name);
  }

  private async applyCourtroom(): Promise<void> {
    if (this.criteria.courtroom === undefined) return;
    await this.textFields.courtroom.fill(this.criteria.courtroom);
  }

  private async applyKeywords(): Promise<void> {
    if (this.criteria.keywords === undefined) return;
    await this.textFields.keywords.fill(this.criteria.keywords);
  }

  private async applyJudge(): Promise<void> {
    if (this.criteria.judge === undefined) return;
    await this.textFields.judge.fill(this.criteria.judge);
  }

  private async applyDefendant(): Promise<void> {
    if (this.criteria.defendant === undefined) return;
    await this.textFields.defendant.fill(this.criteria.defendant);
  }

  private async applyHearingDate(): Promise<void> {
    if (this.criteria.hearingDate === undefined) return;
    await this.hearingDate.apply(this.criteria.hearingDate);
  }

  async build(): Promise<this> {
    log.debug('Apply case-search criteria');
    await this.applyReset();
    await this.applyAdvancedSearch();
    await this.applyCaseNumber();
    await this.applyCourthouse();
    await this.applyCourtroom();
    await this.applyKeywords();
    await this.applyJudge();
    await this.applyDefendant();
    await this.applyHearingDate();
    return this;
  }

  /**
   * Submits the form populated by build() and waits for results to be displayed.
   *
   * @returns An object containing a cases array for the current results page.
   * Each case has caseNumber, courthouse, courtrooms, judges and defendants as
   * trimmed display text. Multiple names remain in their displayed format.
   * No matches returns { cases: [] }; other result pages are not collected.
   */
  async search(): Promise<CaseSearchResults> {
    log.debug('Submit the case search');
    await this.searchButton.click();
    // The result container appears after loading finishes, including for zero matches.
    // build() clears previous results before a new search is submitted.
    await expect(this.results).toBeVisible();
    const cases: CaseSearchResult[] = [];
    const rows = await this.resultRows.all();
    if (rows.length === 0) return { cases };
    const columns = await this.resultColumnIndexes();
    for (const row of rows) {
      const cells = await row.getByRole('cell').allTextContents();
      cases.push({
        caseNumber: cells[columns.caseNumber].trim(),
        courthouse: cells[columns.courthouse].trim(),
        courtrooms: cells[columns.courtrooms].trim(),
        judges: cells[columns.judges].trim(),
        defendants: cells[columns.defendants].trim(),
      });
    }
    return { cases };
  }

  async expectCriteria(criteria: CaseSearchCriteria): Promise<void> {
    for (const name of textFieldNames) {
      const value = criteria[name];
      if (value !== undefined) await expect(this.textFields[name]).toHaveValue(value);
    }
    if (criteria.courthouse !== undefined) {
      if (criteria.courthouse) await this.expectCourthouseSelected(criteria.courthouse);
      else await expect(this.selectedCourthouse).toHaveCount(0);
    }
    if (criteria.hearingDate) await this.hearingDate.expectCriteria(criteria.hearingDate);
  }

  private async expectReset(): Promise<void> {
    for (const name of textFieldNames) await expect(this.textFields[name]).toHaveValue('');
    await expect(this.selectedCourthouse).toHaveCount(0);
    await expect(this.advancedDetails).not.toHaveAttribute('open', '');
  }

  private async expectAdvancedOpen(): Promise<void> {
    await expect(this.advancedDetails).toHaveAttribute('open', '');
  }

  private async expectCourthouseSelected(name: string): Promise<void> {
    await expect(this.selectedCourthouse).toHaveText(name);
  }
}
