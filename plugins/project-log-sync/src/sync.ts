export interface ProjectLogSyncReport {
  created: string[];
  updated: string[];
  unchanged: string[];
  skipped: { path: string; message: string }[];
  warnings: { path: string; message: string }[];
  errors: { path: string; message: string }[];
}

export function createEmptyReport(): ProjectLogSyncReport {
  return {
    created: [],
    updated: [],
    unchanged: [],
    skipped: [],
    warnings: [],
    errors: [],
  };
}
