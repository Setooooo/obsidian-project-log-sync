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

export function parseDailyNote(): ProjectLogEntry[] {
  return [];
}
