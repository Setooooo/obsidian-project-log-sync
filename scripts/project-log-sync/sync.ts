import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ProjectLogSyncSettings } from "../../plugins/project-log-sync/src/settings";
import {
  syncDailyNoteProjectLogs,
  type ProjectLogSyncReport,
  type ProjectLogTargetSnapshot,
  type ProjectLogTargetStore,
} from "../../plugins/project-log-sync/src/sync-core";
import { isDateString, joinVaultPath } from "../../plugins/project-log-sync/src/vault-path";

const DAILY_FOLDER = "Daliy";
const PROJECT_FOLDER = "Project";
const PROJECT_LOG_FOLDER = "01-日志";

export interface ProjectLogCliReport extends ProjectLogSyncReport {
  dryRun: boolean;
}

export interface SyncProjectLogsOptions {
  vaultRoot: string;
  date: string;
  dryRun?: boolean;
}

export async function syncProjectLogs({
  vaultRoot,
  date,
  dryRun = false,
}: SyncProjectLogsOptions): Promise<ProjectLogCliReport> {
  if (!vaultRoot) {
    throw new Error("vaultRoot is required");
  }
  if (!isDateString(date)) {
    throw new Error(`Invalid date: ${date}`);
  }

  const dailyRelativePath = joinVaultPath(DAILY_FOLDER, `${date}.md`);
  const dailyPath = toFileSystemPath(vaultRoot, dailyRelativePath);
  const settings: ProjectLogSyncSettings = {
    dailyFolder: DAILY_FOLDER,
    projectRootFolder: PROJECT_FOLDER,
    projectLogFolder: PROJECT_LOG_FOLDER,
  };

  let dailyContent: string;
  try {
    dailyContent = await readFile(dailyPath, "utf8");
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") {
      return {
        ...createCliReport(date, dryRun),
        errors: [
          {
            path: dailyRelativePath,
            message: `Daily note not found: ${dailyRelativePath}`,
          },
        ],
      };
    }
    throw error;
  }

  const report = await syncDailyNoteProjectLogs({
    date,
    dailyPath: dailyRelativePath,
    dailyContent,
    settings,
    targetStore: createNodeTargetStore(vaultRoot),
    dryRun,
  });

  return {
    ...report,
    dryRun,
  };
}

function createCliReport(date: string, dryRun: boolean): ProjectLogCliReport {
  return {
    date,
    dryRun,
    created: [],
    updated: [],
    unchanged: [],
    skipped: [],
    warnings: [],
    errors: [],
  };
}

interface NodeTargetSnapshot extends ProjectLogTargetSnapshot {
  filePath: string;
}

function createNodeTargetStore(vaultRoot: string): ProjectLogTargetStore<NodeTargetSnapshot> {
  return {
    async read(relativePath) {
      const filePath = toFileSystemPath(vaultRoot, relativePath);
      const existingFile = await readExistingFile(filePath);
      return {
        path: relativePath,
        filePath,
        exists: existingFile.exists,
        content: existingFile.content,
      };
    },

    async write(snapshot, buildContent) {
      await mkdir(path.dirname(snapshot.filePath), { recursive: true });
      await writeFile(snapshot.filePath, buildContent(snapshot.content), "utf8");
    },
  };
}

async function readExistingFile(filePath: string): Promise<{ exists: boolean; content: string }> {
  try {
    return {
      exists: true,
      content: await readFile(filePath, "utf8"),
    };
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") {
      return {
        exists: false,
        content: "",
      };
    }
    throw error;
  }
}

function toFileSystemPath(vaultRoot: string, relativePath: string): string {
  return path.join(vaultRoot, ...relativePath.split("/"));
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}
