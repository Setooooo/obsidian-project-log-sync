import type { ProjectLogSyncSettings } from "./settings";
import {
  createEmptySyncReport,
  syncDailyNoteProjectLogs,
  type ProjectLogSyncReport,
  type ProjectLogTargetSnapshot,
  type ProjectLogTargetStore,
} from "./sync-core";
import { isDateString, joinVaultPath } from "./vault-path";

export type { ProjectLogSyncReport };

type ActiveFile = {
  path: string;
  name: string;
  extension: string;
  basename: string;
};

type VaultFile = Pick<ActiveFile, "path">;

type VaultEntry = Pick<ActiveFile, "path">;

type SyncVault = {
  read(file: VaultFile): Promise<string>;
  create(path: string, content: string): Promise<VaultFile>;
  process(
    file: VaultFile,
    updater: (content: string) => string,
  ): Promise<string>;
  createFolder(path: string): Promise<unknown>;
  getAbstractFileByPath(path: string): VaultEntry | null;
};

type SyncApp = {
  vault: SyncVault;
};

export interface SyncCurrentDailyNoteOptions {
  app: SyncApp;
  activeFile: ActiveFile | null;
  settings: ProjectLogSyncSettings;
}

export async function syncCurrentDailyNote({
  app,
  activeFile,
  settings,
}: SyncCurrentDailyNoteOptions): Promise<ProjectLogSyncReport> {
  const report = createEmptySyncReport();

  if (!activeFile) {
    report.errors.push({ path: "", message: "No active file" });
    return report;
  }

  const date = activeFile.basename;
  const dailyPath = joinVaultPath(settings.dailyFolder, `${date}.md`);
  if (!isDateString(date) || activeFile.path !== dailyPath) {
    report.errors.push({
      path: activeFile.path,
      message: "Current file is not a daily note",
    });
    return report;
  }

  const content = await app.vault.read(activeFile);
  return syncDailyNoteProjectLogs({
    date,
    dailyPath: activeFile.path,
    dailyContent: content,
    settings,
    targetStore: createObsidianTargetStore(app.vault),
  });
}

export function createEmptyReport(): ProjectLogSyncReport {
  return createEmptySyncReport();
}

interface ObsidianTargetSnapshot extends ProjectLogTargetSnapshot {
  file: VaultEntry | null;
}

function createObsidianTargetStore(
  vault: SyncVault,
): ProjectLogTargetStore<ObsidianTargetSnapshot> {
  return {
    async read(path) {
      const file = vault.getAbstractFileByPath(path);
      return {
        path,
        exists: Boolean(file),
        content: file ? await vault.read(file) : "",
        file,
      };
    },

    async write(snapshot, buildContent) {
      if (snapshot.file) {
        await vault.process(snapshot.file, buildContent);
        return;
      }

      await ensureFolderPath(vault, parentPath(snapshot.path));
      await vault.create(snapshot.path, buildContent(snapshot.content));
    },
  };
}

function parentPath(path: string): string {
  return path.split("/").slice(0, -1).join("/");
}

async function ensureFolderPath(vault: SyncVault, folderPath: string): Promise<void> {
  const parts = folderPath.split("/").filter(Boolean);
  for (let index = 0; index < parts.length; index += 1) {
    const currentPath = parts.slice(0, index + 1).join("/");
    if (!vault.getAbstractFileByPath(currentPath)) {
      await vault.createFolder(currentPath);
    }
  }
}
