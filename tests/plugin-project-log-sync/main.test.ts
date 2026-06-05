import assert from "node:assert/strict";
import test from "node:test";

import { PROJECT_LOG_ASSIGNMENT_VIEW_TYPE } from "../../plugins/project-log-sync/src/assignment-constants.ts";
import { registerProjectLogAssignmentPanel } from "../../plugins/project-log-sync/src/assignment-registration.ts";
import { formatSyncNotice } from "../../plugins/project-log-sync/src/notice.ts";
import type { ProjectLogSyncReport } from "../../plugins/project-log-sync/src/sync.ts";

test("formats successful sync report counts", () => {
  const report: ProjectLogSyncReport = {
    date: "2026-06-02",
    created: ["Project/JavaScript/01-日志/2026-06-02.md"],
    updated: [
      "Project/Obsidian/01-日志/2026-06-02.md",
      "Project/TypeScript/01-日志/2026-06-02.md",
    ],
    unchanged: ["Project/CSS/01-日志/2026-06-02.md"],
    skipped: [
      {
        path: "Daliy/2026-06-02.md",
        message: "No project markers found.",
      },
    ],
    warnings: [
      {
        path: "Daliy/2026-06-02.md",
        message: "Legacy marker skipped.",
      },
    ],
    errors: [],
  };

  assert.equal(
    formatSyncNotice(report),
    "Project Log Sync: created 1, updated 2, unchanged 1, skipped 1, warnings 1.",
  );
});

test("formats error report with first error and error count", () => {
  const report: ProjectLogSyncReport = {
    date: null,
    created: [],
    updated: [],
    unchanged: [],
    skipped: [],
    warnings: [],
    errors: [
      {
        path: "Daliy/2026-06-02.md",
        message: "Duplicate heading: 19:46",
      },
      {
        path: "Daliy/2026-06-03.md",
        message: "Invalid project name: Java#Script",
      },
    ],
  };

  assert.equal(
    formatSyncNotice(report),
    "Project Log Sync: 2 errors. First: Duplicate heading: 19:46",
  );
});

test("registers the assignment panel view and open command", async () => {
  const openedViews: string[] = [];
  const registeredViews: string[] = [];
  const commands: { id: string; name: string; callback?: () => unknown }[] = [];
  const ribbonIcons: string[] = [];
  const host = {
    addCommand(command: { id: string; name: string; callback?: () => unknown }) {
      commands.push(command);
      return command;
    },
    addRibbonIcon(icon: string, title: string) {
      ribbonIcons.push(`${icon}:${title}`);
      return {};
    },
    registerView(type: string) {
      registeredViews.push(type);
    },
    workspace: {
      ensureSideLeaf: async (type: string) => {
        openedViews.push(type);
        return {};
      },
    },
  };

  registerProjectLogAssignmentPanel(
    { ...host, app: { workspace: host.workspace } },
    () => ({}),
  );

  assert.deepEqual(registeredViews, [PROJECT_LOG_ASSIGNMENT_VIEW_TYPE]);
  const openCommand = commands.find((command) => command.id === "open-project-log-assignment-panel");
  assert.equal(openCommand?.name, "Open project log assignment panel");

  await openCommand?.callback?.();

  assert.deepEqual(openedViews, [PROJECT_LOG_ASSIGNMENT_VIEW_TYPE]);
  assert.deepEqual(ribbonIcons, ["list-checks:Open project log assignment panel"]);
});
