const TIME_HEADING = /^###\s+(\d{2}:\d{2})\s*$/;
const LEGACY_PROJECT_HEADING = /^###\s+(\d{2}:\d{2})\s+\[project::\s*([^\]]*)\]\s*$/;
const HIDDEN_PROJECT_MARKER = /^%%\s*project::\s*(.*?)\s*%%$/;
const RESERVED_PROJECT_CHARS = /[|#[\]]/;

export interface LegacyProjectHeading {
  time: string;
  projectList: string;
}

export function parseTimeHeading(line: string): string | null {
  return TIME_HEADING.exec(line)?.[1] ?? null;
}

export function parseLegacyProjectHeading(line: string): LegacyProjectHeading | null {
  const match = LEGACY_PROJECT_HEADING.exec(line);
  if (!match) {
    return null;
  }

  return {
    time: match[1],
    projectList: match[2],
  };
}

export function parseHiddenProjectMarker(line: string): string | null {
  return HIDDEN_PROJECT_MARKER.exec(line)?.[1] ?? null;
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
