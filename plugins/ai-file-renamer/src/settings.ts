import { App, PluginSettingTab, Setting } from "obsidian";
import type AiFileRenamerPlugin from "./main";
import {
  DEFAULT_SETTINGS,
  normalizeBaseUrl,
  normalizeMaxContentCharacters,
  type AiFileRenamerSettings,
} from "./settings-data";

export {
  DEFAULT_SETTINGS,
  normalizeSettings,
  type AiFileRenamerSettings,
} from "./settings-data";

export class AiFileRenamerSettingTab extends PluginSettingTab {
  constructor(
    app: App,
    private readonly plugin: AiFileRenamerPlugin,
  ) {
    super(app, plugin);
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName("Base URL")
      .setDesc("OpenAI Responses-compatible API base URL.")
      .addText((text) =>
        text
          .setPlaceholder(DEFAULT_SETTINGS.baseUrl)
          .setValue(this.plugin.settings.baseUrl)
          .onChange(async (value) => {
            this.plugin.settings.baseUrl = normalizeBaseUrl(value);
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("API key")
      .setDesc("Saved locally in Obsidian plugin data.")
      .addText((text) => {
        text.inputEl.type = "password";
        text
          .setPlaceholder("sk-...")
          .setValue(this.plugin.settings.apiKey)
          .onChange(async (value) => {
            this.plugin.settings.apiKey = value.trim();
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName("Model")
      .setDesc("Required model name for the configured Responses API.")
      .addText((text) =>
        text
          .setPlaceholder("model name")
          .setValue(this.plugin.settings.model)
          .onChange(async (value) => {
            this.plugin.settings.model = value.trim();
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Max content characters")
      .setDesc("Long notes are truncated to this many characters before sending.")
      .addText((text) =>
        text
          .setPlaceholder(String(DEFAULT_SETTINGS.maxContentCharacters))
          .setValue(String(this.plugin.settings.maxContentCharacters))
          .onChange(async (value) => {
            this.plugin.settings.maxContentCharacters = normalizeMaxContentCharacters(Number(value));
            await this.plugin.saveSettings();
            this.display();
          }),
      );
  }
}
