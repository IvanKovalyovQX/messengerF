import { Page } from "@playwright/test";
import { Telegram } from "./telegram";
import { Whatsapp } from "./whatsapp";

export class App {
  public whatsapp: Whatsapp;
  public telegram: Telegram;

  // We pass two distinct page objects here
  constructor(tgPage: Page, waPage: Page) {
    this.telegram = new Telegram(tgPage);
    this.whatsapp = new Whatsapp(waPage);
  }
}