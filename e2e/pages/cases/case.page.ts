import { createLogger } from '../../support/logger';
import { expect, type Locator, type Page } from '@playwright/test';
import { type ExpectedCaseDetails } from '../../data/models/case';

const log = createLogger('case');

/**
 * Owns the case-details screen and its hearings table. Checks the selected case's
 * identity and labelled defendant details, then opens a hearing through its row.
 * Search and hearing-screen checks belong to their separate page objects/flows.
 */
export class CasePage {
  private readonly caseHeading: (number: string) => Locator;
  private readonly defendantDetails: Locator;
  private readonly hearingRows: Locator;
  private readonly cellByName: (name: string) => Locator;

  constructor(private readonly page: Page) {
    const details = page.locator('app-case-file');
    this.caseHeading = (number) =>
      details.getByRole('heading', { level: 1, name: `Case ID ${number}`, exact: true });
    this.defendantDetails = details
      .getByRole('heading', { name: 'Defendant(s)', exact: true })
      .locator('xpath=following-sibling::p[1]');
    this.hearingRows = page
      .locator('#hearingsTable')
      .getByRole('table', { name: 'Hearings associated with case' })
      .getByRole('row');
    this.cellByName = (name) => page.getByRole('cell', { name, exact: true });
  }

  /** Navigates directly to a case; the caller verifies its rendered details. */
  async open(caseId: number): Promise<void> {
    log.debug('Open case details');
    await this.page.goto(`/case/${caseId}`);
  }

  /**
   * Opens the only hearing row for the supplied courtroom. The setup fixture uses
   * a unique courtroom per test; multiple matches fail instead of selecting one.
   */
  async openHearing(courtroom: string): Promise<void> {
    log.debug('Open the scenario hearing');
    const hearing = this.hearingRow(courtroom);
    await expect(hearing).toHaveCount(1);
    await hearing.getByRole('link').click();
  }

  private hearingRow(courtroom: string): Locator {
    return this.hearingRows.filter({ has: this.cellByName(courtroom) });
  }

  /** Checks record identity, the case heading and the labelled Defendant(s) value. */
  async expectCaseDetails(expected: ExpectedCaseDetails): Promise<void> {
    log.debug('Verify case details');
    // Verify the API's numeric record ID as well as the user-facing case ID.
    await expect(this.page).toHaveURL((url) => url.pathname === `/case/${expected.id}`);
    await expect(this.caseHeading(expected.number)).toBeVisible();
    await expect(this.defendantDetails).toHaveText(expected.defendant);
  }
}
