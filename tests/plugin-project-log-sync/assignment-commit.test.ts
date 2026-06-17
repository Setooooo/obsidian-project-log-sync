import assert from "node:assert/strict";
import test from "node:test";

import {
  applyAssignmentCommit,
  applyDailyNoteAssignmentCommit,
  previewAssignmentCommit,
} from "../../plugins/project-log-sync/src/assignment-commit.ts";
import { getAssignmentEntries, parseDailyNoteGrammar } from "../../plugins/project-log-sync/src/daily-note-grammar.ts";
import type { ProjectLogSyncSettings } from "../../plugins/project-log-sync/src/settings.ts";
import { createActiveFile, createHarnessVault } from "./harness.ts";

const settings: ProjectLogSyncSettings = {
  dailyFolder: "Daliy",
  projectRootFolder: "Project",
  projectLogFolder: "01-日志",
};

function createEntries(content: string, projects: string[] = ["JavaScript"]) {
  return getAssignmentEntries(parseDailyNoteGrammar({ content })).map((entry) => ({
    ...entry,
    projects,
  }));
}

test("previews assignment commit without writing daily note or project logs", async () => {
  const originalContent = "### 06:39\n测试这个文档";
  const { app, assertMissing, readVaultFile } = createHarnessVault({
    "Daliy/2026-06-03.md": originalContent,
  });
  const file = createActiveFile("Daliy/2026-06-03.md");

  const preview = await previewAssignmentCommit({
    app,
    file,
    originalContent,
    entries: createEntries(originalContent),
    settings,
  });

  assert.deepEqual(preview.dailyNoteChange, {
    path: "Daliy/2026-06-03.md",
    action: "update",
  });
  assert.deepEqual(preview.report.created, [
    "Project/JavaScript/01-日志/2026-06-03.md",
  ]);
  assert.equal(await readVaultFile("Daliy/2026-06-03.md"), originalContent);
  await assertMissing("Project/JavaScript/01-日志/2026-06-03.md");
});

test("previews assignment commit using the hypothetical updated daily content", async () => {
  const originalContent = "### 06:39\n测试这个文档";
  const { app } = createHarnessVault({
    "Daliy/2026-06-03.md": originalContent,
  });

  const preview = await previewAssignmentCommit({
    app,
    file: createActiveFile("Daliy/2026-06-03.md"),
    originalContent,
    entries: createEntries(originalContent, ["TypeScript"]),
    settings,
  });

  assert.deepEqual(preview.report.created, [
    "Project/TypeScript/01-日志/2026-06-03.md",
  ]);
});

test("preview assignment commit rejects externally changed daily notes", async () => {
  const originalContent = "### 06:39\n测试这个文档";
  const { app, writeVaultFile } = createHarnessVault({
    "Daliy/2026-06-03.md": originalContent,
  });
  const file = createActiveFile("Daliy/2026-06-03.md");
  await writeVaultFile("Daliy/2026-06-03.md", "### 06:39\n外部修改");

  await assert.rejects(
    () =>
      previewAssignmentCommit({
        app,
        file,
        originalContent,
        entries: createEntries(originalContent),
        settings,
      }),
    { message: "Daily note changed outside the assignment panel. Reload before applying." },
  );
});

test("applies daily note assignment commit without running project log sync", async () => {
  const originalContent = "### 06:39\n测试这个文档";
  const { app, assertMissing, readVaultFile } = createHarnessVault({
    "Daliy/2026-06-03.md": originalContent,
  });

  const nextContent = await applyDailyNoteAssignmentCommit({
    app,
    file: createActiveFile("Daliy/2026-06-03.md"),
    originalContent,
    entries: createEntries(originalContent),
  });

  assert.equal(
    nextContent,
    "### 06:39\n%% project:: JavaScript %%\n测试这个文档",
  );
  assert.equal(await readVaultFile("Daliy/2026-06-03.md"), nextContent);
  await assertMissing("Project/JavaScript/01-日志/2026-06-03.md");
});

test("applies assignment commit and syncs project logs from the updated daily content", async () => {
  const originalContent = [
    "### 06:39",
    "%% project:: JavaScript %%",
    "我现在开始测试这个文档",
    "",
    "### 09:29",
    "你好哇",
  ].join("\n");
  const { app, readVaultFile } = createHarnessVault({
    "Daliy/2026-06-03.md": originalContent,
    "Project/JavaScript/01-日志/2026-06-03.md": [
      "# 2026-06-03",
      "",
      "<!-- project-log-sync:start -->",
      "![[Daliy/2026-06-03#06:39|2026-06-03 06:39]]",
      "<!-- project-log-sync:end -->",
      "",
    ].join("\n"),
  });

  const report = await applyAssignmentCommit({
    app,
    file: createActiveFile("Daliy/2026-06-03.md"),
    originalContent,
    entries: createEntries(originalContent),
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

test("assignment commit returns sync errors for the caller to handle", async () => {
  const originalContent = "### 06:39\n测试这个文档";
  const { app, readVaultFile } = createHarnessVault({
    "Notes/not-a-daily.md": originalContent,
  });

  const report = await applyAssignmentCommit({
    app,
    file: createActiveFile("Notes/not-a-daily.md"),
    originalContent,
    entries: createEntries(originalContent),
    settings,
  });

  assert.equal(report.errors[0]?.message, "Current file is not a daily note");
  assert.equal(
    await readVaultFile("Notes/not-a-daily.md"),
    "### 06:39\n%% project:: JavaScript %%\n测试这个文档",
  );
});
