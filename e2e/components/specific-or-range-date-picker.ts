import { expect, type Locator } from '@playwright/test';
import { type HearingDateCriteria } from '../data/models/search';

/**
 * Controls the portal's specific-date/date-range widget within a parent form.
 * apply() updates the screen immediately; this component does not store pending
 * criteria, build a form or submit a search. The parent component owns submission.
 * Supply dates as dd/mm/yyyy strings and scope root to the widget being used.
 *
 * @example
 * await datePicker.apply({ specific: '16/12/2026' });
 * await datePicker.apply({ from: '01/12/2026', to: '16/12/2026' });
 */
export class SpecificOrRangeDatePicker {
  private readonly specificRadio: Locator;
  private readonly rangeRadio: Locator;
  private readonly specificInput: Locator;
  private readonly fromInput: Locator;
  private readonly toInput: Locator;

  constructor(root: Locator) {
    this.specificRadio = root.getByRole('radio', { name: 'Specific date', exact: true });
    this.rangeRadio = root.getByRole('radio', { name: 'Date range', exact: true });
    this.specificInput = root.locator('#specific');
    this.fromInput = root.locator('#from');
    this.toInput = root.locator('#to');
  }

  /**
   * Selects the date mode before filling its inputs, because changing modes clears
   * the portal's date controls. Blurs each input to commit its change event.
   *
   * @param date Either { specific } or { from, to }, using dd/mm/yyyy strings.
   * @returns Resolves when the inputs have been filled; does not submit the form.
   */
  async apply(date: HearingDateCriteria): Promise<void> {
    // The portal clears the other date controls when the selected radio changes.
    if (date.specific !== undefined) {
      await this.specificRadio.check();
      await this.enterDate(this.specificInput, date.specific);
    } else {
      await this.rangeRadio.check();
      await this.enterDate(this.fromInput, date.from);
      await this.enterDate(this.toInput, date.to);
    }
  }

  private async enterDate(input: Locator, value: string): Promise<void> {
    await input.fill(value);
    await input.blur();
  }

  /** Verifies the selected mode and input values without changing the form. */
  async expectCriteria(date: HearingDateCriteria): Promise<void> {
    if (date.specific !== undefined) {
      await expect(this.specificRadio).toBeChecked();
      await expect(this.specificInput).toHaveValue(date.specific);
    } else {
      await expect(this.rangeRadio).toBeChecked();
      await expect(this.fromInput).toHaveValue(date.from);
      await expect(this.toInput).toHaveValue(date.to);
    }
  }
}
