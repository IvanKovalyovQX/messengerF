import { expect } from "@playwright/test";
import { AppComponent } from "./appComponent";

export class Whatsapp extends AppComponent {
  private readonly chatBtnlocator = this.page.getByRole('button', { name: 'Бесіди', exact: true })
  private readonly searchBoxLocator = this.page.getByRole('textbox', { name: 'Шукати бесіду або розпочати нову' })
  private readonly chatInputLocator = this.page
    .locator('footer div[contenteditable="true"]')
    .last();

  async waitForLogin() {
    await this.page.goto("https://web.whatsapp.com/");

    while (!(await this.chatBtnlocator.isVisible())) {
      console.log("Waiting for WhatsApp login...");
      await new Promise((r) => setTimeout(r, 5000));
    }
    console.log("WhatsApp logged...");
  }

  async selectChannel(channelName: string) {
    const channel = this.page.getByText(channelName, { exact: true }).first();
    if (await channel.isVisible()) {
      await channel.click();

      // Short wait for the chat to switch
      await this.page.waitForTimeout(1000);
    }
  }

  async expectMessageSent(message: string) {
    await expect(this.page.locator("#main").getByText(message)).toBeVisible();
  }

  async sendMessage(channelName: string, message: string) {
    try {
      // 1. Use the search box to find the contact/group
      console.log('Selecting whatsapp chat')
      await this.searchBoxLocator.waitFor({ state: "visible" });
      await this.searchBoxLocator.click();
      await this.searchBoxLocator.fill(""); 
      await this.searchBoxLocator.fill(channelName);
      console.log("Whatsapp chanels displayed in search ");

      // 2. Select the chat from the search results
      const chatEntry = this.page
        .locator(`span[title="${channelName}"]`)
        .first();
      await chatEntry.waitFor({ state: "visible", timeout: 8000 });
      await chatEntry.click();

      // 3. Fill the footer message box
      await this.chatInputLocator.waitFor({ state: "visible" });
      await this.chatInputLocator.fill(message);
      await this.page.keyboard.press("Enter");

      console.log(`✅ Sent to WhatsApp: ${channelName}`);
    } catch (e) {
      console.error(`❌ Failed to send message to ${channelName}:`, e.message);
    }
  }
}
