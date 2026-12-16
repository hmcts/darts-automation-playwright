import { createLogger } from '../../support/logger';
import { CaseSearchComponent } from '../../components/case-search-component';
import { expect, type Locator, type Page } from '@playwright/test';

const log = createLogger('case-search');

/**
 * Owns navigation to case search and opening a matching result. Its form component
 * owns criteria, form filling, submission and reading result data; flows assert
 * that returned data before opening the case. This page does not prepare records.
 */
export class CaseSearchPage {
  /** Fluent search component: withCriteria() stores, build() fills, search() returns results. */
  readonly form: CaseSearchComponent;
  private readonly searchHeading: Locator;
  private readonly resultRows: Locator;
  private readonly caseLink: (name: string) => Locator;

  constructor(private readonly page: Page) {
    this.searchHeading = page.getByRole('heading', { name: 'Search for a case', exact: true });
    this.form = new CaseSearchComponent(page);
    this.resultRows = page.locator('#search-results').getByRole('row');
    this.caseLink = (name) => page.getByRole('link', { name, exact: true });
  }

  /**
   * Opens search and waits for courthouse reference data before checking the heading.
   * The response wait synchronises UI loading; it does not assert the API contract.
   */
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

  /** Opens the exact case-number link within its matching search-result row. */
  async openCase(caseNumber: string): Promise<void> {
    log.debug('Open the matching case');
    await this.resultRow(caseNumber).getByRole('link', { name: caseNumber, exact: true }).click();
  }

  private resultRow(caseNumber: string): Locator {
    // Scope all checks to the matching row so another case cannot satisfy them.
    return this.resultRows.filter({ has: this.caseLink(caseNumber) });
  }

  /** Checks that the search screen heading is visible. */
  async expectReady(): Promise<void> {
    log.debug('Verify the case-search screen is ready');
    await expect(this.searchHeading).toBeVisible();
  }
}
