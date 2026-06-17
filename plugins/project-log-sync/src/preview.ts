import type { ProjectLogSyncReport } from "./sync";

export interface ProjectLogSyncPreview {
  dailyNoteChange?: {
    path: string;
    action: "update";
  };
  report: ProjectLogSyncReport;
}

export interface ProjectLogSyncPreviewSummary {
  dailyNoteUpdates: number;
  created: number;
  updated: number;
  unchanged: number;
  skipped: number;
  warnings: number;
  errors: number;
  writeableChanges: number;
}

export function getProjectLogSyncPreviewSummary(
  preview: ProjectLogSyncPreview,
): ProjectLogSyncPreviewSummary {
  const dailyNoteUpdates = preview.dailyNoteChange ? 1 : 0;
  const created = preview.report.created.length;
  const updated = preview.report.updated.length;

  return {
    dailyNoteUpdates,
    created,
    updated,
    unchanged: preview.report.unchanged.length,
    skipped: preview.report.skipped.length,
    warnings: preview.report.warnings.length,
    errors: preview.report.errors.length,
    writeableChanges: dailyNoteUpdates + created + updated,
  };
}

export function canConfirmProjectLogSyncPreview(
  preview: ProjectLogSyncPreview,
): boolean {
  const summary = getProjectLogSyncPreviewSummary(preview);
  return summary.errors === 0 && summary.writeableChanges > 0;
}
