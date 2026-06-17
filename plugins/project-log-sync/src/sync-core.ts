import {
  getProjectLogEntries,
  parseDailyNoteGrammar,
  type ProjectLogEntry,
} from "./daily-note-grammar";
import type { ProjectLogSyncSettings } from "./settings";
import { joinVaultPath } from "./vault-path";
import { buildProjectLogContent, type ProjectLogEmbed } from "./writer";

export interface ProjectLogSyncReport {
  date: string | null;
  created: string[];
  updated: string[];
  unchanged: string[];
  skipped: { path: string; message: string }[];
  warnings: { path: string; message: string }[];
  errors: { path: string; message: string }[];
}

export interface ProjectLogTargetSnapshot {
  path: string;
  exists: boolean;
  content: string;
}

export interface ProjectLogTargetStore<
  Snapshot extends ProjectLogTargetSnapshot = ProjectLogTargetSnapshot,
> {
  read(path: string): Promise<Snapshot>;
  write(
    snapshot: Snapshot,
    buildContent: (currentContent: string) => string,
  ): Promise<void>;
}

export interface SyncDailyNoteProjectLogsOptions<
  Snapshot extends ProjectLogTargetSnapshot = ProjectLogTargetSnapshot,
> {
  date: string;
  dailyPath: string;
  dailyContent: string;
  settings: ProjectLogSyncSettings;
  targetStore: ProjectLogTargetStore<Snapshot>;
  dryRun?: boolean;
}

export async function syncDailyNoteProjectLogs<
  Snapshot extends ProjectLogTargetSnapshot = ProjectLogTargetSnapshot,
>({
  date,
  dailyPath,
  dailyContent,
  settings,
  targetStore,
  dryRun = false,
}: SyncDailyNoteProjectLogsOptions<Snapshot>): Promise<ProjectLogSyncReport> {
  const report = createEmptySyncReport(date);

  let entries: ProjectLogEntry[];
  try {
    entries = getProjectLogEntries(parseDailyNoteGrammar({ content: dailyContent }), {
      date,
      relativePath: dailyPath,
      warnings: report.warnings,
    });
  } catch (error) {
    report.errors.push({
      path: dailyPath,
      message: error instanceof Error ? error.message : String(error),
    });
    return report;
  }

  const embedsByProject = groupEmbedsByProject(entries);
  if (embedsByProject.size === 0) {
    report.skipped.push({
      path: dailyPath,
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
    const snapshot = await targetStore.read(targetPath);
    const nextContent = buildSyncedProjectLogContent(date, embeds, snapshot.content);

    if (snapshot.content === nextContent) {
      report.unchanged.push(targetPath);
      continue;
    }

    if (!dryRun) {
      await targetStore.write(snapshot, (currentContent) =>
        buildSyncedProjectLogContent(date, embeds, currentContent),
      );
    }

    if (snapshot.exists) {
      report.updated.push(targetPath);
    } else {
      report.created.push(targetPath);
    }
  }

  return report;
}

export function createEmptySyncReport(date: string | null = null): ProjectLogSyncReport {
  return {
    date,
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

function buildSyncedProjectLogContent(
  date: string,
  embeds: ProjectLogEmbed[],
  existingContent: string,
): string {
  return buildProjectLogContent({
    date,
    embeds,
    existingContent,
  });
}
