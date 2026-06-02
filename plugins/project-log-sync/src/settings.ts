import { App, PluginSettingTab, Setting } from "obsidian";
import type ProjectLogSyncPlugin from "./main";

export interface ProjectLogSyncSettings {
  dailyFolder: string;
  projectRootFolder: string;
  projectLogFolder: string;
}

export const DEFAULT_SETTINGS: ProjectLogSyncSettings = {
  dailyFolder: "Daliy",
  projectRootFolder: "Project",
  projectLogFolder: "01-日志",
};

export class ProjectLogSyncSettingTab extends PluginSettingTab {
  constructor(
    app: App,
    private readonly plugin: ProjectLogSyncPlugin,
  ) {
    super(app, plugin);
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName("Daily folder")
      .setDesc("Folder containing daily notes named YYYY-MM-DD.md.")
      .addText((text) =>
        text
          .setPlaceholder(DEFAULT_SETTINGS.dailyFolder)
          .setValue(this.plugin.settings.dailyFolder)
          .onChange(async (value) => {
            this.plugin.settings.dailyFolder = normalizeFolderSetting(
              value,
              DEFAULT_SETTINGS.dailyFolder,
            );
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Project root folder")
      .setDesc("Folder containing project folders.")
      .addText((text) =>
        text
          .setPlaceholder(DEFAULT_SETTINGS.projectRootFolder)
          .setValue(this.plugin.settings.projectRootFolder)
          .onChange(async (value) => {
            this.plugin.settings.projectRootFolder = normalizeFolderSetting(
              value,
              DEFAULT_SETTINGS.projectRootFolder,
            );
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Project log folder")
      .setDesc("Subfolder inside each project where dated logs are written.")
      .addText((text) =>
        text
          .setPlaceholder(DEFAULT_SETTINGS.projectLogFolder)
          .setValue(this.plugin.settings.projectLogFolder)
          .onChange(async (value) => {
            this.plugin.settings.projectLogFolder = normalizeFolderSetting(
              value,
              DEFAULT_SETTINGS.projectLogFolder,
            );
            await this.plugin.saveSettings();
          }),
      );
  }
}

function normalizeFolderSetting(value: string, fallback: string): string {
  const normalized = value.trim().replace(/^\/+|\/+$/g, "");
  return normalized.length > 0 ? normalized : fallback;
}
