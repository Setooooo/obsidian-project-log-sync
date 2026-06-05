export interface DailyAssignmentEntry {
  time: string;
  bodyPreview: string;
  projects: string[];
  isLegacy: boolean;
  headingLineIndex: number;
  markerLineIndex: number | null;
}

export interface DailyAssignmentState {
  selectedDate: string | null;
  filePath: string | null;
  entries: DailyAssignmentEntry[];
  projectOptions: string[];
  errors: string[];
  isDirty: boolean;
}

export interface ParseDailyAssignmentsOptions {
  content: string;
}

export interface ApplyAssignmentsOptions {
  originalContent: string;
  entries: DailyAssignmentEntry[];
}

const TIME_HEADING = /^###\s+(\d{2}:\d{2})\s*$/;
const LEGACY_TAGGED_TIME_HEADING =
  /^###\s+(\d{2}:\d{2})\s+\[project::\s*([^\]]*)\]\s*$/;
const HIDDEN_PROJECT_MARKER = /^%%\s*project::\s*(.*?)\s*%%$/;
const RESERVED_PROJECT_CHARS = /[|#[\]]/;
const MAX_PREVIEW_LINES = 3;

export function parseDailyAssignments({
  content,
}: ParseDailyAssignmentsOptions): DailyAssignmentEntry[] {
  const entries: DailyAssignmentEntry[] = [];
  const seenHeadings = new Set<string>();
  const lines = content.split(/\r?\n/);

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const legacyMatch = LEGACY_TAGGED_TIME_HEADING.exec(line);
    const headingMatch = TIME_HEADING.exec(line);
    if (!legacyMatch && !headingMatch) {
      continue;
    }

    const time = legacyMatch?.[1] ?? headingMatch?.[1] ?? "";
    if (seenHeadings.has(time)) {
      throw new Error(`Duplicate heading: ${time}`);
    }
    seenHeadings.add(time);

    const nextHeadingIndex = findNextHeadingIndex(lines, index + 1);
    const marker = legacyMatch
      ? null
      : findHiddenProjectMarker(lines, index + 1, nextHeadingIndex);
    const projects = legacyMatch
      ? parseProjectList(legacyMatch[2])
      : parseProjectList(marker?.projectList ?? "");

    entries.push({
      time,
      bodyPreview: buildBodyPreview(lines, index + 1, nextHeadingIndex, marker?.lineIndex ?? null),
      projects,
      isLegacy: Boolean(legacyMatch),
      headingLineIndex: index,
      markerLineIndex: marker?.lineIndex ?? null,
    });
  }

  return entries;
}

export function applyDailyAssignments({
  originalContent,
  entries,
}: ApplyAssignmentsOptions): string {
  validateAssignmentEntries(entries);

  const lines = originalContent.split(/\r?\n/);
  const entriesByHeadingLine = new Map<number, DailyAssignmentEntry>();
  const markerLinesToDelete = new Set<number>();

  for (const entry of entries) {
    entriesByHeadingLine.set(entry.headingLineIndex, entry);
    if (entry.markerLineIndex !== null) {
      markerLinesToDelete.add(entry.markerLineIndex);
    }
  }

  const nextLines: string[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    if (markerLinesToDelete.has(index)) {
      continue;
    }

    const entry = entriesByHeadingLine.get(index);
    if (!entry) {
      nextLines.push(lines[index]);
      continue;
    }

    nextLines.push(`### ${entry.time}`);
    if (entry.projects.length > 0) {
      nextLines.push(renderProjectMarker(entry.projects));
    }
  }

  return nextLines.join("\n");
}

export function normalizeProjectName(project: string): string {
  const normalized = project.trim();
  if (RESERVED_PROJECT_CHARS.test(normalized)) {
    throw new Error(`Invalid project name: ${normalized}`);
  }
  return normalized;
}

function findNextHeadingIndex(lines: string[], startIndex: number): number {
  for (let index = startIndex; index < lines.length; index += 1) {
    if (TIME_HEADING.test(lines[index]) || LEGACY_TAGGED_TIME_HEADING.test(lines[index])) {
      return index;
    }
  }

  return lines.length;
}

function findHiddenProjectMarker(
  lines: string[],
  startIndex: number,
  endIndex: number,
): { lineIndex: number; projectList: string } | null {
  for (let index = startIndex; index < endIndex; index += 1) {
    const line = lines[index];
    if (line.trim() === "") {
      continue;
    }

    const markerMatch = HIDDEN_PROJECT_MARKER.exec(line);
    if (markerMatch) {
      return { lineIndex: index, projectList: markerMatch[1] };
    }

    return null;
  }

  return null;
}

function parseProjectList(projectList: string): string[] {
  const projects: string[] = [];
  const seen = new Set<string>();

  for (const project of projectList.split(",")) {
    const normalized = normalizeProjectName(project);
    if (normalized.length === 0 || seen.has(normalized)) {
      continue;
    }

    seen.add(normalized);
    projects.push(normalized);
  }

  return projects;
}

function buildBodyPreview(
  lines: string[],
  startIndex: number,
  endIndex: number,
  markerLineIndex: number | null,
): string {
  const previewLines: string[] = [];

  for (let index = startIndex; index < endIndex; index += 1) {
    if (index === markerLineIndex) {
      continue;
    }

    const trimmed = lines[index].trim();
    if (trimmed.length === 0) {
      continue;
    }

    previewLines.push(trimmed);
    if (previewLines.length >= MAX_PREVIEW_LINES) {
      break;
    }
  }

  return previewLines.join("\n");
}

function validateAssignmentEntries(entries: DailyAssignmentEntry[]): void {
  const seenHeadings = new Set<string>();

  for (const entry of entries) {
    if (seenHeadings.has(entry.time)) {
      throw new Error(`Duplicate heading: ${entry.time}`);
    }
    seenHeadings.add(entry.time);
    parseProjectList(entry.projects.join(","));
  }
}

function renderProjectMarker(projects: string[]): string {
  return `%% project:: ${parseProjectList(projects.join(",")).join(", ")} %%`;
}
