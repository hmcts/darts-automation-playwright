import { expect, type Locator, type Page } from '@playwright/test';
import { createLogger } from '../../support/logger';

const log = createLogger('transcript-times');

interface TimeInputs {
  hour: Locator;
  minutes: Locator;
  seconds: Locator;
}

export class TranscriptTimesPage {
  private readonly heading: Locator;
  private readonly continueButton: Locator;
  private readonly startTimeInputs: TimeInputs;
  private readonly endTimeInputs: TimeInputs;
  private readonly eventRows: Locator;
  private readonly cellByName: (name: string) => Locator;

  constructor(page: Page) {
    this.heading = page.getByRole('heading', {
      name: 'Events, audio and specific times requests',
      exact: true,
    });
    this.continueButton = page.getByRole('button', { name: 'Continue', exact: true });
    this.startTimeInputs = {
      hour: page.locator('#start-hour-input'),
      minutes: page.locator('#start-minutes-input'),
      seconds: page.locator('#start-seconds-input'),
    };
    this.endTimeInputs = {
      hour: page.locator('#end-hour-input'),
      minutes: page.locator('#end-minutes-input'),
      seconds: page.locator('#end-seconds-input'),
    };
    this.eventRows = page.locator('app-request-times #event-table').getByRole('row');
    this.cellByName = (name) => page.getByRole('cell', { name, exact: true });
  }

  async selectInterval(startTime: string, endTime: string): Promise<void> {
    log.debug('Enter the transcript time interval');
    await this.fillTime(this.startTimeInputs, startTime);
    await this.fillTime(this.endTimeInputs, endTime);
    await this.continueButton.click();
  }

  async selectIntervalFromEvents(startTime: string, endTime: string): Promise<void> {
    log.debug('Select hearing events to populate the transcript time interval');
    for (const [time, name] of [
      [startTime, 'Hearing started'],
      [endTime, 'Hearing ended'],
    ] as const) {
      await this.expectSingleEvent(time, name);
      await this.eventRow(time, name).getByRole('checkbox').check();
    }
    await this.expectSelectedInterval(startTime, endTime);
    await this.continueButton.click();
  }

  private async fillTime(inputs: TimeInputs, time: string): Promise<void> {
    const [hour, minutes, seconds] = time.split(':');
    await inputs.hour.fill(hour);
    await inputs.minutes.fill(minutes);
    await inputs.seconds.fill(seconds);
  }

  private eventRow(time: string, name: string): Locator {
    return this.eventRows
      .filter({ has: this.cellByName(time) })
      .filter({ has: this.cellByName(name) });
  }

  async expectReady(): Promise<void> {
    await expect(this.heading).toBeVisible();
  }

  private async expectSingleEvent(time: string, name: string): Promise<void> {
    await expect(this.eventRow(time, name)).toHaveCount(1);
  }

  private async expectSelectedInterval(startTime: string, endTime: string): Promise<void> {
    for (const [inputs, time] of [
      [this.startTimeInputs, startTime],
      [this.endTimeInputs, endTime],
    ] as const) {
      const [hour, minutes, seconds] = time.split(':');
      await expect(inputs.hour).toHaveValue(hour);
      await expect(inputs.minutes).toHaveValue(minutes);
      await expect(inputs.seconds).toHaveValue(seconds);
    }
  }
}
