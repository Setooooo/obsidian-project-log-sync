import {
  parseHiddenProjectMarker,
  parseLegacyProjectHeading,
  parseProjectList,
  parseTimeHeading,
} from "./daily-note-rules";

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

export interface ParseDailyNoteOptions {
  date: string;
  relativePath: string;
  content: string;
  warnings?: ProjectLogWarning[];
}

export function parseDailyNote({
  date,
  relativePath,
  content,
  warnings = [],
}: ParseDailyNoteOptions): ProjectLogEntry[] {
  const entries: ProjectLogEntry[] = [];
  const seenHeadings = new Set<string>();
  const notePath = stripMarkdownExtension(relativePath);
  const lines = content.split(/\r?\n/);

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const legacyHeading = parseLegacyProjectHeading(line);
    if (legacyHeading) {
      warnings.push({
        path: relativePath,
        message: `Legacy visible project marker skipped at ${legacyHeading.time}; use %% project:: ${legacyHeading.projectList.trim()} %% under ### ${legacyHeading.time}.`,
      });
      continue;
    }

    const time = parseTimeHeading(line);
    if (!time) {
      continue;
    }

    const heading = time;
    if (seenHeadings.has(heading)) {
      throw new Error(`Duplicate heading: ${heading}`);
    }
    seenHeadings.add(heading);

    const marker = findHiddenProjectMarker(lines, index + 1);
    if (!marker) {
      continue;
    }

    const projects = parseProjectList(marker.projectList);

    entries.push({
      date,
      relativePath,
      time,
      heading,
      projects,
      embedTarget: `${notePath}#${heading}`,
      alias: `${date} ${time}`,
    });
  }

  return entries;
}

function stripMarkdownExtension(relativePath: string): string {
  return relativePath.replace(/\.md$/i, "");
}

function findHiddenProjectMarker(
  lines: string[],
  startIndex: number,
): { projectList: string } | null {
  for (let index = startIndex; index < lines.length; index += 1) {
    const line = lines[index];
    if (line.trim() === "") {
      continue;
    }

    const projectList = parseHiddenProjectMarker(line);
    if (projectList !== null) {
      return { projectList };
    }

    return null;
  }

  return null;
}
