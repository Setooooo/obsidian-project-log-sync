import assert from "node:assert/strict";
import test from "node:test";

import {
  loadAssignmentState,
  resolveInitialDailyFile,
  scanProjectOptions,
} from "../../plugins/project-log-sync/src/assignment-service.ts";
import type { ProjectLogSyncSettings } from "../../plugins/project-log-sync/src/settings.ts";
import { createActiveFile, createHarnessVault } from "./harness.ts";

const settings: ProjectLogSyncSettings = {
  dailyFolder: "Daliy",
  projectRootFolder: "Project",
  projectLogFolder: "01-日志",
};

test("resolves the current daily note before falling back to the latest daily note", () => {
  const { app } = createHarnessVault({
    "Daliy/2026-06-02.md": "older",
    "Daliy/2026-06-03.md": "newer",
    "Project/JavaScript/note.md": "project",
  });

  assert.equal(
    resolveInitialDailyFile({
      app,
      activeFile: createActiveFile("Daliy/2026-06-02.md"),
      settings,
    })?.path,
    "Daliy/2026-06-02.md",
  );
  assert.equal(
    resolveInitialDailyFile({
      app,
      activeFile: createActiveFile("Project/JavaScript/note.md"),
      settings,
    })?.path,
    "Daliy/2026-06-03.md",
  );
});

test("scans project folder names and merges manual project names", () => {
  const { app, folders } = createHarnessVault({
    "Project/README.md": "not a project folder",
  });
  folders.add("Project");
  folders.add("Project/JavaScript");
  folders.add("Project/TypeScript");
  folders.add("Project/JavaScript/01-日志");

  assert.deepEqual(
    scanProjectOptions({
      app,
      settings,
      manualProjects: ["Obsidian", "JavaScript", " "],
    }),
    ["JavaScript", "Obsidian", "TypeScript"],
  );
});

test("marks legacy assignments dirty so they can be migrated without other edits", async () => {
  const { app } = createHarnessVault({
    "Daliy/2026-06-03.md": "### 06:39 [project:: JavaScript]\n旧格式日志",
  });

  const state = await loadAssignmentState({
    app,
    file: createActiveFile("Daliy/2026-06-03.md"),
    settings,
    manualProjects: [],
  });

  assert.equal(state.entries[0]?.isLegacy, true);
  assert.equal(state.isDirty, true);
});

test("loads assignment state for a selected daily note", async () => {
  const { app, folders } = createHarnessVault({
    "Daliy/2026-06-03.md": "### 06:39\n%% project:: JavaScript %%\n测试这个文档",
  });
  folders.add("Project");
  folders.add("Project/JavaScript");

  const state = await loadAssignmentState({
    app,
    file: createActiveFile("Daliy/2026-06-03.md"),
    settings,
    manualProjects: [],
  });

  assert.equal(state.selectedDate, "2026-06-03");
  assert.equal(state.filePath, "Daliy/2026-06-03.md");
  assert.deepEqual(state.projectOptions, ["JavaScript"]);
  assert.equal(state.entries[0]?.time, "06:39");
  assert.equal(state.entries[0]?.bodyPreview, "测试这个文档");
  assert.equal(state.isDirty, false);
  assert.deepEqual(state.errors, []);
});
