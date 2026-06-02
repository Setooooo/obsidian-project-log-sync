import { Notice, Plugin } from "obsidian";
import {
  DEFAULT_SETTINGS,
  ProjectLogSyncSettingTab,
  type ProjectLogSyncSettings,
} from "./settings";

export default class ProjectLogSyncPlugin extends Plugin {
  settings: ProjectLogSyncSettings = DEFAULT_SETTINGS;

  async onload(): Promise<void> {
    await this.loadSettings();

    this.addCommand({
      id: "sync-current-daily-note",
      name: "Sync current daily note",
      callback: () => {
        new Notice("Project Log Sync is installed. Sync logic comes next.");
      },
    });

    this.addSettingTab(new ProjectLogSyncSettingTab(this.app, this));
  }

  async loadSettings(): Promise<void> {
    this.settings = {
      ...DEFAULT_SETTINGS,
      ...(await this.loadData()),
    };
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }
}
