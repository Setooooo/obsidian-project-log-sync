import assert from "node:assert/strict";
import test from "node:test";

import {
  getProjectLogSyncPreviewSummary,
  canConfirmProjectLogSyncPreview,
  type ProjectLogSyncPreview,
} from "../../plugins/project-log-sync/src/preview.ts";

function createPreview(
  overrides: Partial<ProjectLogSyncPreview> = {},
): ProjectLogSyncPreview {
  return {
    report: {
      date: "2026-06-03",
      created: [],
      updated: [],
      unchanged: [],
      skipped: [],
      warnings: [],
      errors: [],
    },
    ...overrides,
  };
}

test("preview confirmation is enabled when project logs will be written", () => {
  const preview = createPreview({
    report: {
      date: "2026-06-03",
      created: ["Project/JavaScript/01-日志/2026-06-03.md"],
      updated: [],
      unchanged: [],
      skipped: [],
      warnings: [],
      errors: [],
    },
  });

  assert.equal(canConfirmProjectLogSyncPreview(preview), true);
  assert.deepEqual(getProjectLogSyncPreviewSummary(preview), {
    dailyNoteUpdates: 0,
    created: 1,
    updated: 0,
    unchanged: 0,
    skipped: 0,
    warnings: 0,
    errors: 0,
    writeableChanges: 1,
  });
});

test("daily note updates count as writeable preview changes", () => {
  const preview = createPreview({
    dailyNoteChange: {
      path: "Daliy/2026-06-03.md",
      action: "update",
    },
  });

  assert.equal(canConfirmProjectLogSyncPreview(preview), true);
  assert.equal(getProjectLogSyncPreviewSummary(preview).writeableChanges, 1);
});

test("preview confirmation is disabled when there are errors", () => {
  const preview = createPreview({
    report: {
      date: "2026-06-03",
      created: ["Project/JavaScript/01-日志/2026-06-03.md"],
      updated: [],
      unchanged: [],
      skipped: [],
      warnings: [],
      errors: [{ path: "Daliy/2026-06-03.md", message: "Invalid project name" }],
    },
  });

  assert.equal(canConfirmProjectLogSyncPreview(preview), false);
});

test("warnings do not disable preview confirmation", () => {
  const preview = createPreview({
    report: {
      date: "2026-06-03",
      created: [],
      updated: ["Project/JavaScript/01-日志/2026-06-03.md"],
      unchanged: [],
      skipped: [],
      warnings: [{ path: "Daliy/2026-06-03.md", message: "Legacy marker" }],
      errors: [],
    },
  });

  assert.equal(canConfirmProjectLogSyncPreview(preview), true);
});

test("preview confirmation is disabled when there are no writeable changes", () => {
  const preview = createPreview({
    report: {
      date: "2026-06-03",
      created: [],
      updated: [],
      unchanged: ["Project/JavaScript/01-日志/2026-06-03.md"],
      skipped: [],
      warnings: [],
      errors: [],
    },
  });

  assert.equal(canConfirmProjectLogSyncPreview(preview), false);
});
