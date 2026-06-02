import type { ProjectLogSyncReport } from "./sync";

export function formatSyncNotice(report: ProjectLogSyncReport): string {
  if (report.errors.length > 0) {
    return `Project Log Sync: ${report.errors.length} errors. First: ${report.errors[0].message}`;
  }

  return [
    `Project Log Sync: created ${report.created.length}`,
    `updated ${report.updated.length}`,
    `unchanged ${report.unchanged.length}`,
    `skipped ${report.skipped.length}`,
    `warnings ${report.warnings.length}.`,
  ].join(", ");
}
