import assert from "node:assert/strict";
import test from "node:test";

import {
  canConfirmProjectLogSyncPreview,
  getProjectLogSyncPreviewSummary,
  getProjectLogSyncPreviewProjection,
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

  assert.deepEqual(getProjectLogSyncPreviewProjection(preview), {
    canConfirm: true,
    disabledReason: null,
    sections: [
      {
        title: "Project logs to create",
        items: ["Project/JavaScript/01-日志/2026-06-03.md"],
      },
    ],
    summary: {
      dailyNoteUpdates: 0,
      created: 1,
      updated: 0,
      unchanged: 0,
      skipped: 0,
      warnings: 0,
      errors: 0,
      writeableChanges: 1,
    },
  });
});

test("preview projection includes daily note updates and report sections", () => {
  const preview = createPreview({
    dailyNoteChange: {
      path: "Daliy/2026-06-03.md",
      action: "update",
    },
    report: {
      date: "2026-06-03",
      created: ["Project/JavaScript/01-日志/2026-06-03.md"],
      updated: ["Project/TypeScript/01-日志/2026-06-03.md"],
      unchanged: ["Project/Obsidian/01-日志/2026-06-03.md"],
      skipped: [{ path: "Daliy/2026-06-02.md", message: "No tagged project log entries found" }],
      warnings: [{ path: "Daliy/2026-06-03.md", message: "Legacy marker" }],
      errors: [],
    },
  });

  assert.deepEqual(getProjectLogSyncPreviewProjection(preview).sections, [
    {
      title: "Daily note update",
      items: ["Daliy/2026-06-03.md"],
    },
    {
      title: "Project logs to create",
      items: ["Project/JavaScript/01-日志/2026-06-03.md"],
    },
    {
      title: "Project logs to update",
      items: ["Project/TypeScript/01-日志/2026-06-03.md"],
    },
    {
      title: "Unchanged project logs",
      items: ["Project/Obsidian/01-日志/2026-06-03.md"],
    },
    {
      title: "Skipped",
      items: ["Daliy/2026-06-02.md: No tagged project log entries found"],
    },
    {
      title: "Warnings",
      items: ["Daliy/2026-06-03.md: Legacy marker"],
    },
  ]);
});

test("daily note updates count as writeable preview changes", () => {
  const preview = createPreview({
    dailyNoteChange: {
      path: "Daliy/2026-06-03.md",
      action: "update",
    },
  });

  assert.deepEqual(getProjectLogSyncPreviewProjection(preview), {
    canConfirm: true,
    disabledReason: null,
    sections: [
      {
        title: "Daily note update",
        items: ["Daliy/2026-06-03.md"],
      },
    ],
    summary: {
      dailyNoteUpdates: 1,
      created: 0,
      updated: 0,
      unchanged: 0,
      skipped: 0,
      warnings: 0,
      errors: 0,
      writeableChanges: 1,
    },
  });
});

test("preview projection disables confirmation when there are errors", () => {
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

  assert.deepEqual(getProjectLogSyncPreviewProjection(preview), {
    canConfirm: false,
    disabledReason: "Resolve errors before applying.",
    sections: [
      {
        title: "Project logs to create",
        items: ["Project/JavaScript/01-日志/2026-06-03.md"],
      },
      {
        title: "Errors",
        items: ["Daliy/2026-06-03.md: Invalid project name"],
      },
    ],
    summary: {
      dailyNoteUpdates: 0,
      created: 1,
      updated: 0,
      unchanged: 0,
      skipped: 0,
      warnings: 0,
      errors: 1,
      writeableChanges: 1,
    },
  });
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

  assert.equal(getProjectLogSyncPreviewProjection(preview).canConfirm, true);
});

test("preview projection disables confirmation when there are no writeable changes", () => {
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

  assert.deepEqual(getProjectLogSyncPreviewProjection(preview), {
    canConfirm: false,
    disabledReason: "There are no file changes to apply.",
    sections: [
      {
        title: "Unchanged project logs",
        items: ["Project/JavaScript/01-日志/2026-06-03.md"],
      },
    ],
    summary: {
      dailyNoteUpdates: 0,
      created: 0,
      updated: 0,
      unchanged: 1,
      skipped: 0,
      warnings: 0,
      errors: 0,
      writeableChanges: 0,
    },
  });
});

test("preview projection formats messages without a path", () => {
  const preview = createPreview({
    report: {
      date: "2026-06-03",
      created: [],
      updated: [],
      unchanged: [],
      skipped: [{ path: "", message: "No tagged project log entries found" }],
      warnings: [],
      errors: [],
    },
  });

  assert.deepEqual(getProjectLogSyncPreviewProjection(preview).sections, [
    {
      title: "Skipped",
      items: ["No tagged project log entries found"],
    },
  ]);
});

test("legacy summary helper remains compatible with existing callers", () => {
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
  assert.equal(canConfirmProjectLogSyncPreview(preview), true);
});
