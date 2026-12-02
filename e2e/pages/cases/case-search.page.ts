import { createLogger } from '../../support/logger';
import { PortalNavigation } from '../../components/portal-navigation';
import { CaseSearchFormComponent } from '../../components/case-search-form';
import { expect, type Locator, type Page } from '@playwright/test';

const log = createLogger('case-search');

interface ExpectedSearchResult {
  number: string;
  courthouseDisplayName: string;
  courtroom: string;
  defendant: string;
}

export class CaseSearchPage {
  readonly form: CaseSearchFormComponent;
  private readonly navigation: PortalNavigation;
  private readonly searchHeading: Locator;
  private readonly moreCriteriaHeading: Locator;
  private readonly moreCriteriaMessage: Locator;
  private readonly resultRows: Locator;
  private readonly caseLink: (name: string) => Locator;

  constructor(private readonly page: Page) {
    this.searchHeading = page.getByRole('heading', { name: 'Search for a case', exact: true });
    this.form = new CaseSearchFormComponent(page);
    this.moreCriteriaHeading = page.getByRole('heading', {
      name: 'We need more information to search for a case',
      exact: true,
    });
    this.moreCriteriaMessage = page.getByText(
      'Refine your search by adding more information and try again.',
      { exact: true },
    );
    this.navigation = new PortalNavigation(page);
    this.resultRows = page.locator('#search-results').getByRole('row');
    this.caseLink = (name) => page.getByRole('link', { name, exact: true });
  }

  async open(): Promise<void> {
    log.debug('Open case search');
    // Register before navigation: the autocomplete is rebuilt when reference data arrives.
    const courthousesLoaded = this.page.waitForResponse(
      (response) => new URL(response.url()).pathname === '/api/courthouses',
    );
    await Promise.all([
      this.page.goto('/search'),
      courthousesLoaded.then((response) => response.finished()),
    ]);
    await this.expectReady();
  }

  async openYourAudio(): Promise<void> {
    await this.navigation.openYourAudio();
  }

  async openCase(caseNumber: string): Promise<void> {
    log.debug('Open the matching case');
    await this.resultRow(caseNumber).getByRole('link', { name: caseNumber, exact: true }).click();
  }

  private resultRow(caseNumber: string): Locator {
    // Scope all checks to the matching row so another case cannot satisfy them.
    return this.resultRows.filter({ has: this.caseLink(caseNumber) });
  }

  async expectMoreCriteriaRequired(): Promise<void> {
    await expect(this.moreCriteriaHeading).toBeVisible();
    await expect(this.moreCriteriaMessage).toBeVisible();
  }

  async expectReportingRestriction(caseNumber: string): Promise<void> {
    // The warning is a sibling row, so tie it to this case rather than any warning.
    const warning = this.resultRow(caseNumber).locator('xpath=following-sibling::tr[1]');
    await expect(warning).toContainText('There are restrictions against this case');
  }

  async expectCaseInResults(expected: ExpectedSearchResult): Promise<void> {
    log.debug('Verify the matching search result');
    const row = this.resultRow(expected.number);
    await expect(row).toHaveCount(1);
    for (const value of [expected.courthouseDisplayName, expected.courtroom, expected.defendant]) {
      await expect(row.getByRole('cell', { name: value, exact: true })).toBeVisible();
    }
  }

  async expectJudgeInResults(caseNumber: string, judge: string): Promise<void> {
    log.debug('Verify the judge in the matching result');
    await expect(
      this.resultRow(caseNumber).getByRole('cell', { name: judge, exact: true }),
    ).toBeVisible();
  }

  async expectReady(): Promise<void> {
    await expect(this.searchHeading).toBeVisible();
  }
}
