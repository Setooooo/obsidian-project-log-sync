import {
  getAssignmentEntries,
  normalizeProjectName,
  parseDailyNoteGrammar,
  type DailyAssignmentEntry,
} from "./daily-note-grammar";
import type { ProjectLogSyncSettings } from "./settings";
import { isDateString, joinVaultPath } from "./vault-path";

type VaultFile = {
  path: string;
  name: string;
  extension: string;
  basename: string;
};

type VaultEntry = {
  path: string;
  name?: string;
  children?: VaultEntry[];
};

type AssignmentVault = {
  read(file: VaultFile): Promise<string>;
  getAllLoadedFiles(): VaultEntry[];
  getMarkdownFiles(): VaultFile[];
};

type AssignmentApp = {
  vault: AssignmentVault;
};

export interface AssignmentState extends DailyAssignmentState {
  originalContent: string;
}

export interface DailyAssignmentState {
  selectedDate: string | null;
  filePath: string | null;
  entries: DailyAssignmentEntry[];
  projectOptions: string[];
  errors: string[];
  isDirty: boolean;
}

export interface ResolveInitialDailyFileOptions {
  app: AssignmentApp;
  activeFile: VaultFile | null;
  settings: ProjectLogSyncSettings;
}

export interface LoadAssignmentStateOptions {
  app: AssignmentApp;
  file: VaultFile;
  settings: ProjectLogSyncSettings;
  manualProjects: string[];
}

export interface ScanProjectOptionsOptions {
  app: AssignmentApp;
  settings: ProjectLogSyncSettings;
  manualProjects: string[];
}

export function resolveInitialDailyFile({
  app,
  activeFile,
  settings,
}: ResolveInitialDailyFileOptions): VaultFile | null {
  if (activeFile && isDailyFile(activeFile, settings)) {
    return activeFile;
  }

  return getDailyFiles(app, settings).at(-1) ?? null;
}

export async function loadAssignmentState({
  app,
  file,
  settings,
  manualProjects,
}: LoadAssignmentStateOptions): Promise<AssignmentState> {
  if (!isDailyFile(file, settings)) {
    return createErrorState(file, [`Not a daily note: ${file.path}`]);
  }

  try {
    const originalContent = await app.vault.read(file);
    const entries = getAssignmentEntries(parseDailyNoteGrammar({ content: originalContent }));
    return {
      selectedDate: file.basename,
      filePath: file.path,
      originalContent,
      entries,
      projectOptions: scanProjectOptions({ app, settings, manualProjects }),
      errors: [],
      isDirty: entries.some((entry) => entry.isLegacy),
    };
  } catch (error) {
    return createErrorState(file, [error instanceof Error ? error.message : String(error)]);
  }
}

export function scanProjectOptions({
  app,
  settings,
  manualProjects,
}: ScanProjectOptionsOptions): string[] {
  const projectNames = new Set<string>();
  const rootPrefix = `${settings.projectRootFolder}/`;

  for (const entry of app.vault.getAllLoadedFiles()) {
    const parts = entry.path.split("/");
    if (
      parts.length !== 2 ||
      !entry.path.startsWith(rootPrefix) ||
      !Array.isArray(entry.children)
    ) {
      continue;
    }

    const projectName = parts[1];
    if (projectName.length > 0) {
      projectNames.add(normalizeProjectName(projectName));
    }
  }

  for (const project of manualProjects) {
    const normalized = normalizeProjectName(project);
    if (normalized.length > 0) {
      projectNames.add(normalized);
    }
  }

  return [...projectNames].sort((a, b) => a.localeCompare(b));
}

export function getDailyFiles(app: AssignmentApp, settings: ProjectLogSyncSettings): VaultFile[] {
  return app.vault
    .getMarkdownFiles()
    .filter((file) => isDailyFile(file, settings))
    .sort((a, b) => a.basename.localeCompare(b.basename));
}

export function isDailyFile(file: VaultFile, settings: ProjectLogSyncSettings): boolean {
  const expectedPath = joinVaultPath(settings.dailyFolder, `${file.basename}.md`);
  return file.extension === "md" && isDateString(file.basename) && file.path === expectedPath;
}

function createErrorState(file: VaultFile, errors: string[]): AssignmentState {
  return {
    selectedDate: file.basename,
    filePath: file.path,
    originalContent: "",
    entries: [],
    projectOptions: [],
    errors,
    isDirty: false,
  };
}
