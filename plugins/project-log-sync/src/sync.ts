import { parseDailyNote, type ProjectLogEntry } from "./parser";
import type { ProjectLogSyncSettings } from "./settings";
import { buildProjectLogContent, type ProjectLogEmbed } from "./writer";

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
    updater: (content: string) => string | Promise<string>,
  ): Promise<string>;
  createFolder(path: string): Promise<unknown>;
  getAbstractFileByPath(path: string): VaultEntry | null;
};

type SyncApp = {
  vault: SyncVault;
};

export interface ProjectLogSyncReport {
  date: string | null;
  created: string[];
  updated: string[];
  unchanged: string[];
  skipped: { path: string; message: string }[];
  warnings: { path: string; message: string }[];
  errors: { path: string; message: string }[];
}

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
  const report = createEmptyReport();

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

  report.date = date;
  const content = await app.vault.read(activeFile);

  let entries: ProjectLogEntry[];
  try {
    entries = parseDailyNote({
      date,
      relativePath: activeFile.path,
      content,
      warnings: report.warnings,
    });
  } catch (error) {
    report.errors.push({
      path: activeFile.path,
      message: error instanceof Error ? error.message : String(error),
    });
    return report;
  }

  const embedsByProject = groupEmbedsByProject(entries);
  if (embedsByProject.size === 0) {
    report.skipped.push({
      path: activeFile.path,
      message: "No tagged project log entries found",
    });
    return report;
  }

  for (const [project, embeds] of embedsByProject) {
    const targetPath = joinVaultPath(
      settings.projectRootFolder,
      project,
      settings.projectLogFolder,
      `${date}.md`,
    );
    const targetFile = app.vault.getAbstractFileByPath(targetPath);

    if (targetFile) {
      const existingContent = await app.vault.read(targetFile);
      const nextContent = buildProjectLogContent({
        date,
        embeds,
        existingContent,
      });

      if (existingContent === nextContent) {
        report.unchanged.push(targetPath);
        continue;
      }

      await app.vault.process(targetFile, (currentContent) =>
        buildProjectLogContent({
          date,
          embeds,
          existingContent: currentContent,
        }),
      );
      report.updated.push(targetPath);
      continue;
    }

    const nextContent = buildProjectLogContent({ date, embeds });
    await ensureFolderPath(app.vault, parentPath(targetPath));
    await app.vault.create(targetPath, nextContent);
    report.created.push(targetPath);
  }

  return report;
}

export function createEmptyReport(): ProjectLogSyncReport {
  return {
    date: null,
    created: [],
    updated: [],
    unchanged: [],
    skipped: [],
    warnings: [],
    errors: [],
  };
}

function groupEmbedsByProject(entries: ProjectLogEntry[]): Map<string, ProjectLogEmbed[]> {
  const projects = new Map<string, ProjectLogEmbed[]>();

  for (const entry of entries) {
    for (const project of entry.projects) {
      if (!projects.has(project)) {
        projects.set(project, []);
      }

      projects.get(project)?.push({
        time: entry.time,
        target: entry.embedTarget,
        alias: entry.alias,
      });
    }
  }

  return projects;
}

function joinVaultPath(...segments: string[]): string {
  return segments
    .flatMap((segment) => segment.split(/[\\/]+/))
    .map((segment) => segment.trim())
    .filter(Boolean)
    .join("/");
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

function isDateString(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}
