import {
  applyDailyNoteAssignments,
  type DailyAssignmentEntry,
} from "./daily-note-grammar";
import type { ProjectLogSyncPreview } from "./preview";
import { syncDailyNoteContent, type ProjectLogSyncReport } from "./sync";
import type { ProjectLogSyncSettings } from "./settings";

const DAILY_NOTE_CHANGED_MESSAGE =
  "Daily note changed outside the assignment panel. Reload before applying.";

type VaultFile = {
  path: string;
  name: string;
  extension: string;
  basename: string;
};

type VaultEntry = Pick<VaultFile, "path">;

type AssignmentCommitVault = {
  read(file: VaultFile): Promise<string>;
  create(path: string, content: string): Promise<VaultFile>;
  process(file: VaultFile, updater: (content: string) => string): Promise<string>;
  createFolder(path: string): Promise<unknown>;
  getAbstractFileByPath(path: string): VaultEntry | null;
};

type AssignmentCommitApp = {
  vault: AssignmentCommitVault;
};

export interface AssignmentCommitOptions {
  app: AssignmentCommitApp;
  file: VaultFile;
  originalContent: string;
  entries: DailyAssignmentEntry[];
  settings: ProjectLogSyncSettings;
}

export interface DailyNoteAssignmentCommitOptions {
  app: AssignmentCommitApp;
  file: VaultFile;
  originalContent: string;
  entries: DailyAssignmentEntry[];
}

export async function previewAssignmentCommit({
  app,
  file,
  originalContent,
  entries,
  settings,
}: AssignmentCommitOptions): Promise<ProjectLogSyncPreview> {
  const currentContent = await readCurrentDailyNoteContent({
    app,
    file,
    originalContent,
  });
  const nextContent = applyDailyNoteAssignments({
    originalContent: currentContent,
    entries,
  });
  const report = await syncDailyNoteContent({
    app,
    file,
    dailyContent: nextContent,
    settings,
    dryRun: true,
  });

  return {
    dailyNoteChange:
      nextContent !== currentContent
        ? {
            path: file.path,
            action: "update",
          }
        : undefined,
    report,
  };
}

export async function applyAssignmentCommit({
  app,
  file,
  originalContent,
  entries,
  settings,
}: AssignmentCommitOptions): Promise<ProjectLogSyncReport> {
  await readCurrentDailyNoteContent({
    app,
    file,
    originalContent,
  });
  const nextContent = await applyDailyNoteAssignmentCommit({
    app,
    file,
    originalContent,
    entries,
  });

  return syncDailyNoteContent({
    app,
    file,
    dailyContent: nextContent,
    settings,
  });
}

export async function applyDailyNoteAssignmentCommit({
  app,
  file,
  originalContent,
  entries,
}: DailyNoteAssignmentCommitOptions): Promise<string> {
  return app.vault.process(file, (currentContent) => {
    assertDailyNoteUnchanged(currentContent, originalContent);

    return applyDailyNoteAssignments({
      originalContent: currentContent,
      entries,
    });
  });
}

async function readCurrentDailyNoteContent({
  app,
  file,
  originalContent,
}: Omit<DailyNoteAssignmentCommitOptions, "entries">): Promise<string> {
  const currentContent = await app.vault.read(file);
  assertDailyNoteUnchanged(currentContent, originalContent);
  return currentContent;
}

function assertDailyNoteUnchanged(currentContent: string, originalContent: string): void {
  if (currentContent !== originalContent) {
    throw new Error(DAILY_NOTE_CHANGED_MESSAGE);
  }
}
