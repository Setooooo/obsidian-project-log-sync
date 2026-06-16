import assert from "node:assert/strict";
import test from "node:test";

import {
  applyAssignmentStateAndSync,
  applyAssignmentState,
  loadAssignmentState,
  previewAssignmentStateAndSync,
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

test("applies assignment state only when the file has not changed externally", async () => {
  const { app, readVaultFile, writeVaultFile } = createHarnessVault({
    "Daliy/2026-06-03.md": "### 06:39\n测试这个文档",
  });
  const file = createActiveFile("Daliy/2026-06-03.md");
  const state = await loadAssignmentState({
    app,
    file,
    settings,
    manualProjects: [],
  });

  await writeVaultFile("Daliy/2026-06-03.md", "### 06:39\n外部修改");

  await assert.rejects(
    () =>
      applyAssignmentState({
        app,
        file,
        originalContent: state.originalContent,
        entries: [{ ...state.entries[0], projects: ["JavaScript"] }],
      }),
    { message: "Daily note changed outside the assignment panel. Reload before applying." },
  );

  assert.equal(await readVaultFile("Daliy/2026-06-03.md"), "### 06:39\n外部修改");
});

test("applies assignment state without running project log sync", async () => {
  const { app, assertMissing, readVaultFile } = createHarnessVault({
    "Daliy/2026-06-03.md": "### 06:39\n测试这个文档",
  });
  const file = createActiveFile("Daliy/2026-06-03.md");
  const state = await loadAssignmentState({
    app,
    file,
    settings,
    manualProjects: [],
  });

  await applyAssignmentState({
    app,
    file,
    originalContent: state.originalContent,
    entries: [{ ...state.entries[0], projects: ["JavaScript"] }],
  });

  assert.equal(
    await readVaultFile("Daliy/2026-06-03.md"),
    "### 06:39\n%% project:: JavaScript %%\n测试这个文档",
  );
  await assertMissing("Project/JavaScript/01-日志/2026-06-03.md");
});

test("previews assignment apply and project log sync without writing files", async () => {
  const { app, assertMissing, readVaultFile } = createHarnessVault({
    "Daliy/2026-06-03.md": "### 06:39\n测试这个文档",
  });
  const file = createActiveFile("Daliy/2026-06-03.md");
  const state = await loadAssignmentState({
    app,
    file,
    settings,
    manualProjects: [],
  });

  const preview = await previewAssignmentStateAndSync({
    app,
    file,
    originalContent: state.originalContent,
    entries: [{ ...state.entries[0], projects: ["JavaScript"] }],
    settings,
  });

  assert.deepEqual(preview.dailyNoteChange, {
    path: "Daliy/2026-06-03.md",
    action: "update",
  });
  assert.deepEqual(preview.report.created, [
    "Project/JavaScript/01-日志/2026-06-03.md",
  ]);
  assert.equal(await readVaultFile("Daliy/2026-06-03.md"), "### 06:39\n测试这个文档");
  await assertMissing("Project/JavaScript/01-日志/2026-06-03.md");
});

test("assignment preview sync uses the hypothetical updated daily content", async () => {
  const { app } = createHarnessVault({
    "Daliy/2026-06-03.md": "### 06:39\n测试这个文档",
  });
  const file = createActiveFile("Daliy/2026-06-03.md");
  const state = await loadAssignmentState({
    app,
    file,
    settings,
    manualProjects: [],
  });

  const preview = await previewAssignmentStateAndSync({
    app,
    file,
    originalContent: state.originalContent,
    entries: [{ ...state.entries[0], projects: ["TypeScript"] }],
    settings,
  });

  assert.deepEqual(preview.report.created, [
    "Project/TypeScript/01-日志/2026-06-03.md",
  ]);
});

test("assignment preview rejects externally changed daily notes", async () => {
  const { app, writeVaultFile } = createHarnessVault({
    "Daliy/2026-06-03.md": "### 06:39\n测试这个文档",
  });
  const file = createActiveFile("Daliy/2026-06-03.md");
  const state = await loadAssignmentState({
    app,
    file,
    settings,
    manualProjects: [],
  });

  await writeVaultFile("Daliy/2026-06-03.md", "### 06:39\n外部修改");

  await assert.rejects(
    () =>
      previewAssignmentStateAndSync({
        app,
        file,
        originalContent: state.originalContent,
        entries: [{ ...state.entries[0], projects: ["JavaScript"] }],
        settings,
      }),
    { message: "Daily note changed outside the assignment panel. Reload before applying." },
  );
});

test("applies assignment state and syncs the selected daily note into project logs", async () => {
  const { app, readVaultFile } = createHarnessVault({
    "Daliy/2026-06-03.md": [
      "### 06:39",
      "%% project:: JavaScript %%",
      "我现在开始测试这个文档",
      "",
      "### 09:29",
      "你好哇",
    ].join("\n"),
    "Project/JavaScript/01-日志/2026-06-03.md": [
      "# 2026-06-03",
      "",
      "<!-- project-log-sync:start -->",
      "![[Daliy/2026-06-03#06:39|2026-06-03 06:39]]",
      "<!-- project-log-sync:end -->",
      "",
    ].join("\n"),
  });
  const file = createActiveFile("Daliy/2026-06-03.md");
  const state = await loadAssignmentState({
    app,
    file,
    settings,
    manualProjects: [],
  });

  const report = await applyAssignmentStateAndSync({
    app,
    file,
    originalContent: state.originalContent,
    entries: state.entries.map((entry) => ({
      ...entry,
      projects: ["JavaScript"],
    })),
    settings,
  });

  assert.deepEqual(report.updated, ["Project/JavaScript/01-日志/2026-06-03.md"]);
  assert.equal(
    await readVaultFile("Project/JavaScript/01-日志/2026-06-03.md"),
    [
      "# 2026-06-03",
      "",
      "<!-- project-log-sync:start -->",
      "![[Daliy/2026-06-03#06:39|2026-06-03 06:39]]",
      "",
      "![[Daliy/2026-06-03#09:29|2026-06-03 09:29]]",
      "<!-- project-log-sync:end -->",
      "",
    ].join("\n"),
  );
});
