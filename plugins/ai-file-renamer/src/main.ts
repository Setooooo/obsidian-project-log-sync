import { Notice, Plugin, requestUrl, type TFile } from "obsidian";
import { requestFilenameSuggestion } from "./ai-client";
import { confirmAiFileRename } from "./rename-modal";
import { runAiFileRenameCommand } from "./rename-flow";
import {
  AiFileRenamerSettingTab,
  DEFAULT_SETTINGS,
  normalizeSettings,
  type AiFileRenamerSettings,
} from "./settings";

export default class AiFileRenamerPlugin extends Plugin {
  settings: AiFileRenamerSettings = DEFAULT_SETTINGS;

  async onload(): Promise<void> {
    await this.loadSettings();

    this.addCommand({
      id: "suggest-ai-filename-for-current-note",
      name: "Suggest AI filename for current note",
      callback: async () => {
        try {
          await runAiFileRenameCommand<TFile>({
            settings: this.settings,
            getActiveFile: () => this.app.workspace.getActiveFile(),
            readFile: (file) => this.app.vault.cachedRead(file),
            suggestFilename: ({ file, content, truncated }) =>
              requestFilenameSuggestion({
                requestUrl,
                settings: this.settings,
                file,
                content,
                truncated,
              }),
            confirmRename: (input) =>
              confirmAiFileRename(this.app, {
                ...input,
                pathExists: (path) => this.app.vault.getAbstractFileByPath(path) !== null,
              }),
            pathExists: (path) => this.app.vault.getAbstractFileByPath(path) !== null,
            renameFile: (file, newPath) => this.app.fileManager.renameFile(file, newPath),
            notice: (message) => new Notice(message),
          });
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          new Notice(`AI File Renamer: ${message}`);
        }
      },
    });

    this.addSettingTab(new AiFileRenamerSettingTab(this.app, this));
  }

  async loadSettings(): Promise<void> {
    this.settings = normalizeSettings(await this.loadData());
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }
}
