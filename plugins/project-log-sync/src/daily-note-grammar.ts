const TIME_HEADING = /^###\s+(\d{2}:\d{2})\s*$/;
const LEGACY_PROJECT_HEADING = /^###\s+(\d{2}:\d{2})\s+\[project::\s*([^\]]*)\]\s*$/;
const HIDDEN_PROJECT_MARKER = /^%%\s*project::\s*(.*?)\s*%%$/;
const RESERVED_PROJECT_CHARS = /[|#[\]]/;
const DEFAULT_PREVIEW_LINE_LIMIT = 3;
const GRAMMAR_DATA: unique symbol = Symbol("DailyNoteGrammar");

interface DailyNoteBlock {
  time: string;
  headingLineIndex: number;
  endLineIndex: number;
  legacyProjectList: string | null;
  markerLineIndex: number | null;
  markerProjectList: string | null;
}

interface DailyNoteGrammarData {
  lines: string[];
  blocks: DailyNoteBlock[];
}

export type DailyNoteGrammar = {
  readonly [GRAMMAR_DATA]: DailyNoteGrammarData;
};

export interface ParseDailyNoteGrammarOptions {
  content: string;
}

export interface ProjectLogEntry {
  date: string;
  relativePath: string;
  time: string;
  heading: string;
  projects: string[];
  embedTarget: string;
  alias: string;
}

export interface ProjectLogWarning {
  path: string;
  message: string;
}

export interface GetProjectLogEntriesOptions {
  date: string;
  relativePath: string;
  warnings?: ProjectLogWarning[];
}

export interface DailyAssignmentEntry {
  time: string;
  bodyPreview: string;
  projects: string[];
  isLegacy: boolean;
  headingLineIndex: number;
  markerLineIndex: number | null;
}

export interface GetAssignmentEntriesOptions {
  previewLineLimit?: number;
}

export interface ApplyDailyNoteAssignmentsOptions {
  originalContent: string;
  entries: DailyAssignmentEntry[];
}

interface LegacyProjectHeading {
  time: string;
  projectList: string;
}

export function parseDailyNoteGrammar({
  content,
}: ParseDailyNoteGrammarOptions): DailyNoteGrammar {
  const lines = content.split(/\r?\n/);
  const headingCandidates: {
    time: string;
    headingLineIndex: number;
    legacyProjectList: string | null;
  }[] = [];
  const seenHeadings = new Set<string>();

  for (let index = 0; index < lines.length; index += 1) {
    const legacyHeading = parseLegacyProjectHeading(lines[index]);
    const time = legacyHeading?.time ?? parseTimeHeading(lines[index]);
    if (!time) {
      continue;
    }

    if (seenHeadings.has(time)) {
      throw new Error(`Duplicate heading: ${time}`);
    }
    seenHeadings.add(time);

    headingCandidates.push({
      time,
      headingLineIndex: index,
      legacyProjectList: legacyHeading?.projectList ?? null,
    });
  }

  const blocks = headingCandidates.map((heading, index) => {
    const endLineIndex = headingCandidates[index + 1]?.headingLineIndex ?? lines.length;
    const marker = heading.legacyProjectList
      ? null
      : findHiddenProjectMarker(lines, heading.headingLineIndex + 1, endLineIndex);

    return {
      ...heading,
      endLineIndex,
      markerLineIndex: marker?.lineIndex ?? null,
      markerProjectList: marker?.projectList ?? null,
    };
  });

  return { [GRAMMAR_DATA]: { lines, blocks } };
}

export function getProjectLogEntries(
  grammar: DailyNoteGrammar,
  { date, relativePath, warnings = [] }: GetProjectLogEntriesOptions,
): ProjectLogEntry[] {
  const entries: ProjectLogEntry[] = [];
  const notePath = stripMarkdownExtension(relativePath);

  for (const block of grammar[GRAMMAR_DATA].blocks) {
    if (block.legacyProjectList !== null) {
      warnings.push({
        path: relativePath,
        message: `Legacy visible project marker skipped at ${block.time}; use %% project:: ${block.legacyProjectList.trim()} %% under ### ${block.time}.`,
      });
      continue;
    }

    if (block.markerProjectList === null) {
      continue;
    }

    entries.push({
      date,
      relativePath,
      time: block.time,
      heading: block.time,
      projects: parseProjectList(block.markerProjectList),
      embedTarget: `${notePath}#${block.time}`,
      alias: `${date} ${block.time}`,
    });
  }

  return entries;
}

export function getAssignmentEntries(
  grammar: DailyNoteGrammar,
  { previewLineLimit = DEFAULT_PREVIEW_LINE_LIMIT }: GetAssignmentEntriesOptions = {},
): DailyAssignmentEntry[] {
  const { lines, blocks } = grammar[GRAMMAR_DATA];

  return blocks.map((block) => ({
    time: block.time,
    bodyPreview: buildBodyPreview(lines, block, previewLineLimit),
    projects: parseProjectList(block.legacyProjectList ?? block.markerProjectList ?? ""),
    isLegacy: block.legacyProjectList !== null,
    headingLineIndex: block.headingLineIndex,
    markerLineIndex: block.markerLineIndex,
  }));
}

export function applyDailyNoteAssignments({
  originalContent,
  entries,
}: ApplyDailyNoteAssignmentsOptions): string {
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

export function parseProjectList(projectList: string): string[] {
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

function parseTimeHeading(line: string): string | null {
  return TIME_HEADING.exec(line)?.[1] ?? null;
}

function parseLegacyProjectHeading(line: string): LegacyProjectHeading | null {
  const match = LEGACY_PROJECT_HEADING.exec(line);
  if (!match) {
    return null;
  }

  return {
    time: match[1],
    projectList: match[2],
  };
}

function parseHiddenProjectMarker(line: string): string | null {
  return HIDDEN_PROJECT_MARKER.exec(line)?.[1] ?? null;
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

    const projectList = parseHiddenProjectMarker(line);
    if (projectList !== null) {
      return { lineIndex: index, projectList };
    }

    return null;
  }

  return null;
}

function buildBodyPreview(
  lines: string[],
  block: DailyNoteBlock,
  previewLineLimit: number,
): string {
  const previewLines: string[] = [];

  for (let index = block.headingLineIndex + 1; index < block.endLineIndex; index += 1) {
    if (index === block.markerLineIndex) {
      continue;
    }

    const trimmed = lines[index].trim();
    if (trimmed.length === 0) {
      continue;
    }

    previewLines.push(trimmed);
    if (previewLines.length >= previewLineLimit) {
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

function stripMarkdownExtension(relativePath: string): string {
  return relativePath.replace(/\.md$/i, "");
}
