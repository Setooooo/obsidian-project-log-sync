import { Notice, Plugin } from "obsidian";
import { PROJECT_LOG_ASSIGNMENT_VIEW_TYPE } from "./assignment-constants";
import {
  ProjectLogAssignmentView,
} from "./assignment-view";
import { registerProjectLogAssignmentPanel } from "./assignment-registration";
import { formatSyncNotice } from "./notice";
import {
  DEFAULT_SETTINGS,
  ProjectLogSyncSettingTab,
  type ProjectLogSyncSettings,
} from "./settings";
import {
  syncCurrentDailyNote,
  type SyncCurrentDailyNoteOptions,
} from "./sync";

export default class ProjectLogSyncPlugin extends Plugin {
  settings: ProjectLogSyncSettings = DEFAULT_SETTINGS;

  async onload(): Promise<void> {
    await this.loadSettings();

    registerProjectLogAssignmentPanel(
      this,
      (leaf) => new ProjectLogAssignmentView(leaf as never, this),
    );

    this.addCommand({
      id: "sync-current-daily-note",
      name: "Sync current daily note",
      callback: async () => {
        const report = await syncCurrentDailyNote({
          app: this.app as unknown as SyncCurrentDailyNoteOptions["app"],
          activeFile: this.app.workspace.getActiveFile(),
          settings: this.settings,
        });
        new Notice(formatSyncNotice(report));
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
