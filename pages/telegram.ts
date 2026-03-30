import { AppComponent } from "./appComponent";

export class Telegram extends AppComponent {
  // Telegram Web (Windows) locators tend to change often by class names.
  // Prefer stable layout anchors like left column / header, and message bubbles with data-mid.
  private readonly chatListLocator = this.page.locator(
    "#LeftColumn .chatlist-parts, .chatlist-parts, #LeftMainHeader",
  );
  private readonly chatlistWinLocator = this.page.locator("#LeftMainHeader");

  // Message container in Telegram Web often looks like:
  // <div class="message-content-wrapper ..."><div class="..."><div class="text-content ...">...</div></div></div>
  private readonly messageBubbleLocator = this.page.locator(
    ".message-content-wrapper",
  );

  async waitForLogin() {
    await this.open("https://web.telegram.org/");
    // Keep polling until the left UI appears (means the user is logged in).
    while (
      !(await this.chatListLocator.isVisible()) &&
      !(await this.chatlistWinLocator.isVisible())
    ) {
      console.log("Waiting for Telegram login...");
      await this.page.waitForTimeout(5000);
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
    const count = await this.messageBubbleLocator.count();
    const result: { id: string; text: string }[] = [];
    
    // Select the last 5 visible message containers
    const start = Math.max(0, count - 5);

    for (let i = start; i < count; i++) {
      const bubble = this.messageBubbleLocator.nth(i);

      // In your HTML example the time is inside `.MessageMeta .message-time`
      // and there's no `data-mid`, so build a compact stable id.
      const { id, text } = await bubble
        .evaluate((el) => {
          const wrapper = el as HTMLElement;
          const textNode =
            wrapper.querySelector(".text-content") ?? wrapper.querySelector(".message-content");

          const clone = (textNode ?? wrapper).cloneNode(true) as HTMLElement;
          clone.querySelectorAll(".MessageMeta, .message-time").forEach((n) => n.remove());

          // Preserve Telegram formatting:
          // - convert <br> to real newlines
          // - normalize NBSP to spaces
          // - keep emojis/text from nested tags/links
          clone.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));

          const time =
            wrapper.querySelector(".MessageMeta .message-time")?.textContent?.trim() ?? "";
          const text = clone.innerText.replace(/\u00a0/g, " ").trim();

          // Deterministic lightweight hash for processedIds deduplication.
          let hash = 0;
          for (let i = 0; i < text.length; i++) {
            hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
          }
          const id = `${time}::${hash.toString(16)}`;
          return { id: id || `manual-${Date.now()}`, text };
        })
        .catch(() => ({ id: `manual-${i}`, text: "" }));

      if (text) {
        result.push({ id, text });
      }
    }
    console.log("Scraped Messages:", result);
    return result;
  }
}
