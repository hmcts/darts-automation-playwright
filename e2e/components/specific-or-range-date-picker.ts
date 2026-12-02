import { expect, type Locator } from '@playwright/test';
import { type HearingDateCriteria } from '../data/search';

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
