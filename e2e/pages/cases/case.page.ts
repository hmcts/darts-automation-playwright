import { createLogger } from '../../support/logger';
import { expect, type Locator, type Page } from '@playwright/test';
import { DateTime } from 'luxon';
import { type HearingHistory } from '../../data/hearing-history';

export type HearingSortColumn = 'Hearing date' | 'Courtroom';
export type SortDirection = 'ascending' | 'descending';

const log = createLogger('case');

interface ExpectedCaseDetails {
  id: number;
  number: string;
  defendant: string;
}

export class CasePage {
  private readonly caseHeading: (number: string) => Locator;
  private readonly defendantText: (name: string) => Locator;
  private readonly hearingRows: Locator;
  private readonly hearingTable: Locator;
  private readonly hearingBodyRows: Locator;
  private readonly hearingLink: (caseId: number, hearingId: number) => Locator;
  private readonly cellByName: (name: string) => Locator;
  private readonly searchBreadcrumb: Locator;
  private readonly sortHeader: (column: HearingSortColumn) => Locator;

  constructor(private readonly page: Page) {
    this.caseHeading = (number) =>
      page.getByRole('heading', { level: 1, name: `Case ID ${number}`, exact: true });
    this.defendantText = (name) => page.getByText(name, { exact: true });
    this.hearingRows = page
      .locator('#hearingsTable')
      .getByRole('table', { name: 'Hearings associated with case' })
      .getByRole('row');
    this.hearingTable = page.locator('#hearingsTable');
    this.hearingBodyRows = page.locator('#hearingsTable tbody tr');
    this.hearingLink = (caseId, hearingId) =>
      this.hearingTable.locator(`a[href="/case/${caseId}/hearing/${hearingId}"]`);
    this.cellByName = (name) => page.getByRole('cell', { name, exact: true });
    this.searchBreadcrumb = page
      .locator('app-breadcrumb')
      .getByRole('link', { name: 'Search', exact: true });

    this.sortHeader = (column) =>
      this.hearingTable.getByRole('columnheader', { name: `${column} column header`, exact: true });
  }

  async open(caseId: number): Promise<void> {
    log.debug('Open case details');
    await this.page.goto(`/case/${caseId}`);
  }

  async openHearing(courtroom: string): Promise<void> {
    log.debug('Open the scenario hearing');
    const hearing = this.hearingRow(courtroom);
    await hearing.getByRole('link').click();
  }

  async returnToSearch(): Promise<void> {
    log.debug('Return to the previous search through the case breadcrumb');
    await this.searchBreadcrumb.click();
  }

  async sortHearings(column: HearingSortColumn, direction: SortDirection): Promise<void> {
    log.debug(`Sort hearing history by ${column} ${direction}`);
    const header = this.sortHeader(column);
    const button = header.getByRole('button', {
      name: `Sortable column for ${column}`,
      exact: true,
    });
    for (let attempt = 0; attempt < 2; attempt++) {
      const previous = await header.getAttribute('aria-sort');
      if (previous === direction) break;
      await button.click();
      await this.expectSortChanged(header, previous);
    }
    await this.expectSortDirection(header, direction);
  }

  private hearingRow(courtroom: string): Locator {
    return this.hearingRows.filter({ has: this.cellByName(courtroom) });
  }

  async expectCaseDetails(expected: ExpectedCaseDetails): Promise<void> {
    log.debug('Verify case details');
    // Verify the API's numeric record ID as well as the user-facing case ID.
    await expect(this.page).toHaveURL((url) => url.pathname === `/case/${expected.id}`);
    await expect(this.caseHeading(expected.number)).toBeVisible();
    await expect(this.defendantText(expected.defendant)).toBeVisible();
  }

  async expectHearingsLoaded(history: HearingHistory): Promise<void> {
    log.debug('Wait for the complete test-owned hearing history');
    await expect(this.hearingBodyRows).toHaveCount(history.hearings.length);
    for (const hearing of history.hearings) {
      await expect(this.hearingLink(history.courtCase.id, hearing.id)).toBeVisible();
    }
  }

  async expectHearingOrder(
    history: HearingHistory,
    column: HearingSortColumn,
    direction: SortDirection,
  ): Promise<void> {
    log.debug(`Verify hearing rows ordered by ${column} ${direction}`);
    const expected = [...history.hearings].sort((left, right) =>
      column === 'Hearing date'
        ? left.date.localeCompare(right.date)
        : left.courtroom.localeCompare(right.courtroom),
    );
    if (direction === 'descending') expected.reverse();
    const rows = this.hearingBodyRows;
    await expect(rows).toHaveCount(expected.length);
    for (const [index, hearing] of expected.entries()) {
      const row = rows.nth(index);
      const date = DateTime.fromISO(hearing.date).toFormat('dd MMM yyyy');
      const link = row.getByRole('link', { name: date, exact: true });
      await expect(link).toHaveAttribute(
        'href',
        `/case/${history.courtCase.id}/hearing/${hearing.id}`,
      );
      await expect(row.getByRole('cell').nth(2)).toHaveText(hearing.courtroom);
    }
  }

  private async expectSortChanged(header: Locator, previous: string | null): Promise<void> {
    await expect(header).not.toHaveAttribute('aria-sort', previous ?? 'none');
  }

  private async expectSortDirection(header: Locator, direction: SortDirection): Promise<void> {
    await expect(header).toHaveAttribute('aria-sort', direction);
  }
}
