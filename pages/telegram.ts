import { AppComponent } from "./appComponent";

export class Telegram extends AppComponent {
  private readonly chatListLocator = this.page.locator(".chatlist-parts");
  private readonly messageLocators = this.page.locator(".bubble[data-mid]");

  async waitForLogin() {
    await this.open("https://web.telegram.org/");
    while (!(await this.chatListLocator.isVisible())) {
      console.log("Waiting for Telegram login...");
      await new Promise((r) => setTimeout(r, 5000));
    }
    console.log("Telegram logged...");
  }

  async selectChannel(channelName: string) {
    const channel = this.page
      .getByText(channelName, { exact: true })
      .locator("..")
      .first();
    if (await channel.isVisible()) {
      await channel.click();

      // Short wait for the chat to switch
      await this.page.waitForTimeout(1000);
    }
  }

  async getNewMessages(): Promise<{ id: string; text: string }[]> {
    const count = await this.messageLocators.count();
    const result: { id: string; text: string }[] = [];
    
    // Select the last 5 bubbles that have data-mid
    const start = Math.max(0, count - 5);

    for (let i = start; i < count; i++) {
      const bubble = this.messageLocators.nth(i);
      const id = (await bubble.getAttribute("data-mid")) || `manual-${i}`;
      const messageDiv = bubble.locator(".message");

      if (await messageDiv.isVisible()) {
        const text = await messageDiv
          .evaluate((el) => {
            const clone = el.cloneNode(true) as HTMLElement;
            const timeSpan = clone.querySelector(".time");
            if (timeSpan) timeSpan.remove(); // Remove timestamp
            return clone.innerText.trim();
          })
          .catch(() => "");

        if (text) {
          result.push({ id, text });
        }
      }
    }
    console.log("Scraped Messages:", result);
    return result;
  }
}
