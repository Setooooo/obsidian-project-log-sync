import { Notice, Plugin, type Vault, type WorkspaceLeaf } from "obsidian";
import { ProjectLogAssignmentView } from "./assignment-view";
import { registerProjectLogAssignmentPanel } from "./assignment-registration";
import { formatSyncNotice } from "./notice";
import { confirmProjectLogSyncPreview } from "./preview-modal";
import {
  DEFAULT_SETTINGS,
  ProjectLogSyncSettingTab,
  type ProjectLogSyncSettings,
} from "./settings";
import { syncCurrentDailyNote } from "./sync";

type ProjectLogSyncApp = {
  vault: Pick<Vault, "read" | "create" | "process" | "createFolder" | "getAbstractFileByPath">;
};

export default class ProjectLogSyncPlugin extends Plugin {
  settings: ProjectLogSyncSettings = DEFAULT_SETTINGS;

  async onload(): Promise<void> {
    await this.loadSettings();

    registerProjectLogAssignmentPanel(
      this,
      (leaf: WorkspaceLeaf) => new ProjectLogAssignmentView(leaf, this),
    );

    this.addCommand({
      id: "sync-current-daily-note",
      name: "Sync current daily note",
      callback: async () => {
        const activeFile = this.app.workspace.getActiveFile();
        const previewReport = await syncCurrentDailyNote({
          app: this.app as ProjectLogSyncApp,
          activeFile,
          settings: this.settings,
          dryRun: true,
        });
        const confirmed = await confirmProjectLogSyncPreview(this.app, {
          report: previewReport,
        });
        if (!confirmed) {
          return;
        }

        const report = await syncCurrentDailyNote({
          app: this.app as ProjectLogSyncApp,
          activeFile,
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
