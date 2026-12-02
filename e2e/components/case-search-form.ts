import { expect, type Locator, type Page } from '@playwright/test';
import { type CaseSearchCriteria } from '../data/search';
import { CaseSearchBuilder, type SearchMode } from './case-search-builder';
import { SpecificOrRangeDatePicker } from './specific-or-range-date-picker';
import { createLogger } from '../support/logger';

const log = createLogger('case-search-form');
const textFieldNames = ['caseNumber', 'courtroom', 'keywords', 'judge', 'defendant'] as const;
type TextField = (typeof textFieldNames)[number];

export class CaseSearchFormComponent {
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

  constructor(page: Page) {
    const root = page.locator('app-case-search-form');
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

  withCriteria(criteria: CaseSearchCriteria): CaseSearchBuilder {
    return new CaseSearchBuilder(this, criteria, 'replace');
  }

  refineWithCriteria(criteria: CaseSearchCriteria): CaseSearchBuilder {
    return new CaseSearchBuilder(this, criteria, 'refine');
  }

  async applyCriteria(criteria: CaseSearchCriteria, mode: SearchMode): Promise<void> {
    log.debug(`Apply ${mode === 'replace' ? 'new' : 'refined'} case-search criteria`);
    if (mode === 'replace') {
      await this.clearLink.click();
      await this.expectReset();
    }
    if (this.usesAdvancedCriteria(criteria)) await this.openAdvanced();
    if (criteria.courthouse !== undefined) await this.selectCourthouse(criteria.courthouse);
    for (const name of textFieldNames) {
      const value = criteria[name];
      if (value !== undefined) await this.textFields[name].fill(value);
    }
    if (criteria.hearingDate) await this.hearingDate.apply(criteria.hearingDate);
  }

  async submit(): Promise<void> {
    log.debug('Submit the case search');
    // Result, no-result and validation outcomes are asserted by the journey flow.
    await this.searchButton.click();
  }

  private usesAdvancedCriteria(criteria: CaseSearchCriteria): boolean {
    return (
      criteria.courthouse !== undefined ||
      criteria.hearingDate !== undefined ||
      textFieldNames.some((name) => name !== 'caseNumber' && criteria[name] !== undefined)
    );
  }

  private async openAdvanced(): Promise<void> {
    if ((await this.advancedDetails.getAttribute('open')) === null) {
      await this.advancedToggle.click();
    }
    await this.expectAdvancedOpen();
  }

  private async selectCourthouse(name: string): Promise<void> {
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

  async expectCriteria(criteria: CaseSearchCriteria): Promise<void> {
    if (this.usesAdvancedCriteria(criteria)) await this.expectAdvancedOpen();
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
