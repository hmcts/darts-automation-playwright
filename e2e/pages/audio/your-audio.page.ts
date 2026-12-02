import { expect, type Locator, type Page } from '@playwright/test';
import { PortalNavigation } from '../../components/portal-navigation';

export class YourAudioPage {
  private readonly heading: Locator;
  private readonly navigation: PortalNavigation;

  constructor(page: Page) {
    this.heading = page.getByRole('heading', { name: 'Your audio', exact: true });
    this.navigation = new PortalNavigation(page);
  }

  async returnToSearch(): Promise<void> {
    await this.navigation.openSearch();
  }

  async expectReady(): Promise<void> {
    await expect(this.heading).toBeVisible();
  }
}
