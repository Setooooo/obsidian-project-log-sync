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

const TIME_HEADING = /^###\s+(\d{2}:\d{2})\s*$/;
const LEGACY_TAGGED_TIME_HEADING =
  /^###\s+(\d{2}:\d{2})\s+\[project::\s*([^\]]*)\]\s*$/;
const HIDDEN_PROJECT_MARKER = /^%%\s*project::\s*(.*?)\s*%%$/;
const RESERVED_PROJECT_CHARS = /[|#[\]]/;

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
    const legacyMatch = LEGACY_TAGGED_TIME_HEADING.exec(line);
    if (legacyMatch) {
      const [, time, projectList] = legacyMatch;
      warnings.push({
        path: relativePath,
        message: `Legacy visible project marker skipped at ${time}; use %% project:: ${projectList.trim()} %% under ### ${time}.`,
      });
      continue;
    }

    const headingMatch = TIME_HEADING.exec(line);
    if (!headingMatch) {
      continue;
    }

    const [, time] = headingMatch;
    const heading = time;
    if (seenHeadings.has(heading)) {
      throw new Error(`Duplicate heading: ${heading}`);
    }
    seenHeadings.add(heading);

    const marker = findHiddenProjectMarker(lines, index + 1);
    if (!marker) {
      continue;
    }

    const projects = marker.projectList
      .split(",")
      .map((project) => project.trim())
      .filter(Boolean);

    for (const project of projects) {
      if (RESERVED_PROJECT_CHARS.test(project)) {
        throw new Error(`Invalid project name: ${project}`);
      }
    }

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

    const markerMatch = HIDDEN_PROJECT_MARKER.exec(line);
    if (markerMatch) {
      return { projectList: markerMatch[1] };
    }

    return null;
  }

  return null;
}
