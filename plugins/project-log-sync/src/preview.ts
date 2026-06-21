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

export interface ProjectLogSyncPreviewSection {
  title: string;
  items: string[];
}

export interface ProjectLogSyncPreviewProjection {
  summary: ProjectLogSyncPreviewSummary;
  sections: ProjectLogSyncPreviewSection[];
  canConfirm: boolean;
  disabledReason: string | null;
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

export function getProjectLogSyncPreviewProjection(
  preview: ProjectLogSyncPreview,
): ProjectLogSyncPreviewProjection {
  const summary = getProjectLogSyncPreviewSummary(preview);
  const sections: ProjectLogSyncPreviewSection[] = [];

  if (preview.dailyNoteChange) {
    sections.push({
      title: "Daily note update",
      items: [preview.dailyNoteChange.path],
    });
  }
  addPathSection(sections, "Project logs to create", preview.report.created);
  addPathSection(sections, "Project logs to update", preview.report.updated);
  addPathSection(sections, "Unchanged project logs", preview.report.unchanged);
  addMessageSection(sections, "Skipped", preview.report.skipped);
  addMessageSection(sections, "Warnings", preview.report.warnings);
  addMessageSection(sections, "Errors", preview.report.errors);

  const canConfirm = summary.errors === 0 && summary.writeableChanges > 0;

  return {
    summary,
    sections,
    canConfirm,
    disabledReason: getDisabledReason(summary, canConfirm),
  };
}

export function canConfirmProjectLogSyncPreview(
  preview: ProjectLogSyncPreview,
): boolean {
  return getProjectLogSyncPreviewProjection(preview).canConfirm;
}

function getDisabledReason(
  summary: ProjectLogSyncPreviewSummary,
  canConfirm: boolean,
): string | null {
  if (canConfirm) {
    return null;
  }
  if (summary.errors > 0) {
    return "Resolve errors before applying.";
  }
  return "There are no file changes to apply.";
}

function addPathSection(
  sections: ProjectLogSyncPreviewSection[],
  title: string,
  paths: string[],
): void {
  if (paths.length === 0) {
    return;
  }

  sections.push({ title, items: paths });
}

function addMessageSection(
  sections: ProjectLogSyncPreviewSection[],
  title: string,
  messages: { path: string; message: string }[],
): void {
  if (messages.length === 0) {
    return;
  }

  sections.push({
    title,
    items: messages.map(formatMessage),
  });
}

function formatMessage({ path, message }: { path: string; message: string }): string {
  return path.length > 0 ? `${path}: ${message}` : message;
}
