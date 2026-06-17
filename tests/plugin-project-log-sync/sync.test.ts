import assert from "node:assert/strict";
import test from "node:test";

import { syncCurrentDailyNote } from "../../plugins/project-log-sync/src/sync.ts";
import type { ProjectLogSyncSettings } from "../../plugins/project-log-sync/src/settings.ts";
import { createActiveFile, createHarnessVault } from "./harness.ts";

const settings: ProjectLogSyncSettings = {
  dailyFolder: "Daliy",
  projectRootFolder: "Project",
  projectLogFolder: "01-日志",
};

test("reports an error and writes nothing when there is no active file", async () => {
  const { app, assertMissing } = createHarnessVault();

  const report = await syncCurrentDailyNote({
    app,
    activeFile: null,
    settings,
  });

  assert.equal(report.date, null);
  assert.match(report.errors[0]?.message ?? "", /No active file/);
  assert.deepEqual(report.created, []);
  assert.deepEqual(report.updated, []);
  await assertMissing("Project/JavaScript/01-日志/2026-06-02.md");
});

test("reports an error and writes nothing when current file is not a daily note", async () => {
  const { app, assertMissing } = createHarnessVault({
    "Project/JavaScript/notes.md": "### 19:46\n%% project:: JavaScript %%\n日志",
  });

  const report = await syncCurrentDailyNote({
    app,
    activeFile: createActiveFile("Project/JavaScript/notes.md"),
    settings,
  });

  assert.equal(report.date, null);
  assert.match(report.errors[0]?.message ?? "", /Current file is not a daily note/);
  assert.deepEqual(report.created, []);
  assert.deepEqual(report.updated, []);
  await assertMissing("Project/JavaScript/01-日志/notes.md");
});

test("skips when the daily note has no hidden project markers", async () => {
  const { app, assertMissing } = createHarnessVault({
    "Daliy/2026-06-02.md": "### 19:46\n普通日志",
  });

  const report = await syncCurrentDailyNote({
    app,
    activeFile: createActiveFile("Daliy/2026-06-02.md"),
    settings,
  });

  assert.equal(report.date, "2026-06-02");
  assert.deepEqual(report.skipped, [
    {
      path: "Daliy/2026-06-02.md",
      message: "No tagged project log entries found",
    },
  ]);
  assert.deepEqual(report.created, []);
  await assertMissing("Project/JavaScript/01-日志/2026-06-02.md");
});

test("creates project logs for single and multi-project daily entries", async () => {
  const { app, readVaultFile } = createHarnessVault({
    "Daliy/2026-06-02.md": [
      "### 19:46",
      "%% project:: JavaScript, Obsidian %%",
      "学习数组和对象。",
      "",
      "### 20:10",
      "%% project:: JavaScript %%",
      "练习数组方法。",
    ].join("\n"),
  });

  const report = await syncCurrentDailyNote({
    app,
    activeFile: createActiveFile("Daliy/2026-06-02.md"),
    settings,
  });

  assert.equal(report.date, "2026-06-02");
  assert.deepEqual(report.created, [
    "Project/JavaScript/01-日志/2026-06-02.md",
    "Project/Obsidian/01-日志/2026-06-02.md",
  ]);

  assert.equal(
    await readVaultFile("Project/JavaScript/01-日志/2026-06-02.md"),
    [
      "# 2026-06-02",
      "",
      "<!-- project-log-sync:start -->",
      "![[Daliy/2026-06-02#19:46|2026-06-02 19:46]]",
      "",
      "![[Daliy/2026-06-02#20:10|2026-06-02 20:10]]",
      "<!-- project-log-sync:end -->",
      "",
    ].join("\n"),
  );
  assert.equal(
    await readVaultFile("Project/Obsidian/01-日志/2026-06-02.md"),
    [
      "# 2026-06-02",
      "",
      "<!-- project-log-sync:start -->",
      "![[Daliy/2026-06-02#19:46|2026-06-02 19:46]]",
      "<!-- project-log-sync:end -->",
      "",
    ].join("\n"),
  );
});

test("dry-run reports project log changes without writing files or folders", async () => {
  const { app, assertMissing } = createHarnessVault({
    "Daliy/2026-06-02.md": "### 19:46\n%% project:: JavaScript %%\n日志",
  });

  const report = await syncCurrentDailyNote({
    app,
    activeFile: createActiveFile("Daliy/2026-06-02.md"),
    settings,
    dryRun: true,
  });

  assert.equal(report.date, "2026-06-02");
  assert.deepEqual(report.created, [
    "Project/JavaScript/01-日志/2026-06-02.md",
  ]);
  assert.deepEqual(report.updated, []);
  await assertMissing("Project/JavaScript/01-日志/2026-06-02.md");
  assert.equal(app.vault.getAbstractFileByPath("Project"), null);
});

test("dry-run preserves grammar errors without writing project files", async () => {
  const { app, assertMissing } = createHarnessVault({
    "Daliy/2026-06-02.md": "### 19:46\n%% project:: Java|Script %%\n日志",
  });

  const report = await syncCurrentDailyNote({
    app,
    activeFile: createActiveFile("Daliy/2026-06-02.md"),
    settings,
    dryRun: true,
  });

  assert.equal(report.errors.length, 1);
  assert.match(report.errors[0]?.message ?? "", /Invalid project name/);
  assert.deepEqual(report.created, []);
  assert.deepEqual(report.updated, []);
  await assertMissing("Project/JavaScript/01-日志/2026-06-02.md");
});

test("creates missing nested project log folders recursively", async () => {
  const { app, readVaultFile } = createHarnessVault({
    "Daliy/2026-06-02.md": "### 19:46\n%% project:: NewProject %%\n日志",
  });

  const report = await syncCurrentDailyNote({
    app,
    activeFile: createActiveFile("Daliy/2026-06-02.md"),
    settings,
  });

  assert.deepEqual(report.created, [
    "Project/NewProject/01-日志/2026-06-02.md",
  ]);
  assert.equal(
    await readVaultFile("Project/NewProject/01-日志/2026-06-02.md"),
    [
      "# 2026-06-02",
      "",
      "<!-- project-log-sync:start -->",
      "![[Daliy/2026-06-02#19:46|2026-06-02 19:46]]",
      "<!-- project-log-sync:end -->",
      "",
    ].join("\n"),
  );
});

test("creates a missing daily log when the target folder already exists", async () => {
  const { app, readVaultFile } = createHarnessVault({
    "Daliy/2026-06-02.md": "### 19:46\n%% project:: JavaScript %%\n日志",
  });

  await app.vault.createFolder("Project");
  await app.vault.createFolder("Project/JavaScript");
  await app.vault.createFolder("Project/JavaScript/01-日志");

  const report = await syncCurrentDailyNote({
    app,
    activeFile: createActiveFile("Daliy/2026-06-02.md"),
    settings,
  });

  assert.deepEqual(report.created, [
    "Project/JavaScript/01-日志/2026-06-02.md",
  ]);
  assert.match(
    await readVaultFile("Project/JavaScript/01-日志/2026-06-02.md"),
    /Daliy\/2026-06-02#19:46/,
  );
});

test("updates existing logs while preserving manual content", async () => {
  const { app, readVaultFile } = createHarnessVault({
    "Daliy/2026-06-02.md": "### 19:46\n%% project:: JavaScript %%\n学习数组和对象。",
    "Project/JavaScript/01-日志/2026-06-02.md": [
      "# 2026-06-02",
      "",
      "手写复盘",
      "",
      "<!-- project-log-sync:start -->",
      "![[old]]",
      "<!-- project-log-sync:end -->",
      "",
      "后续计划",
      "",
    ].join("\n"),
  });

  const report = await syncCurrentDailyNote({
    app,
    activeFile: createActiveFile("Daliy/2026-06-02.md"),
    settings,
  });

  assert.deepEqual(report.updated, ["Project/JavaScript/01-日志/2026-06-02.md"]);
  assert.equal(
    await readVaultFile("Project/JavaScript/01-日志/2026-06-02.md"),
    [
      "# 2026-06-02",
      "",
      "手写复盘",
      "",
      "<!-- project-log-sync:start -->",
      "![[Daliy/2026-06-02#19:46|2026-06-02 19:46]]",
      "<!-- project-log-sync:end -->",
      "",
      "后续计划",
      "",
    ].join("\n"),
  );
});

test("reports grammar errors and writes nothing", async () => {
  const { app, assertMissing } = createHarnessVault({
    "Daliy/2026-06-02.md": "### 19:46\n%% project:: Java|Script %%\n学习数组和对象。",
  });

  const report = await syncCurrentDailyNote({
    app,
    activeFile: createActiveFile("Daliy/2026-06-02.md"),
    settings,
  });

  assert.equal(report.date, "2026-06-02");
  assert.equal(report.errors.length, 1);
  assert.equal(report.errors[0]?.path, "Daliy/2026-06-02.md");
  assert.match(report.errors[0]?.message ?? "", /Invalid project name/);
  assert.deepEqual(report.created, []);
  assert.deepEqual(report.updated, []);
  await assertMissing("Project/JavaScript/01-日志/2026-06-02.md");
});
