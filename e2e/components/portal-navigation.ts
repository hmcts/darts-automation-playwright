import { type Locator, type Page } from '@playwright/test';

export class PortalNavigation {
  private readonly adminPortalLink: Locator;
  private readonly usersLink: Locator;
  private readonly yourAudioLink: Locator;
  private readonly searchLink: Locator;

  constructor(page: Page) {
    const primary = page.getByRole('navigation', { name: 'Primary navigation', exact: true });
    this.adminPortalLink = page.getByRole('link', { name: 'Switch to Admin Portal', exact: true });
    this.usersLink = primary.getByRole('link', { name: 'Users', exact: true });
    this.yourAudioLink = primary.getByRole('link', { name: 'Your audio', exact: true });
    this.searchLink = primary.getByRole('link', { name: 'Search', exact: true });
  }

  async switchToAdmin(): Promise<void> {
    await this.adminPortalLink.click();
  }

  async openUsers(): Promise<void> {
    await this.usersLink.click();
  }

  async openYourAudio(): Promise<void> {
    await this.yourAudioLink.click();
  }

  async openSearch(): Promise<void> {
    await this.searchLink.click();
  }
}
