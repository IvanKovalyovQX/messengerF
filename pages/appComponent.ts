import { Page } from "@playwright/test";

export class AppComponent {
  page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async open(path: string) {
    await this.page.goto(path);
  }
}
