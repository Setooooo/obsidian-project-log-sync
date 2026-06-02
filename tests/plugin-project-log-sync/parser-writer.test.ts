import test from "node:test";
import assert from "node:assert/strict";
import { parseDailyNote, type ProjectLogWarning } from "../../plugins/project-log-sync/src/parser.ts";
import { buildProjectLogContent } from "../../plugins/project-log-sync/src/writer.ts";

test("parses hidden project markers after exact time headings", () => {
  const entries = parseDailyNote({
    date: "2026-06-02",
    relativePath: "Daliy/2026-06-02.md",
    content: [
      "### 19:46",
      "",
      "%% project:: JavaScript %%",
      "我今天学习 JavaScript。",
      "",
      "### 20:10",
      "这是没有项目归属的普通日志。",
    ].join("\n"),
  });

  assert.deepEqual(entries, [
    {
      date: "2026-06-02",
      relativePath: "Daliy/2026-06-02.md",
      time: "19:46",
      heading: "19:46",
      projects: ["JavaScript"],
      embedTarget: "Daliy/2026-06-02#19:46",
      alias: "2026-06-02 19:46",
    },
  ]);
});

test("parses multiple projects from one hidden marker", () => {
  const entries = parseDailyNote({
    date: "2026-06-02",
    relativePath: "Daliy/2026-06-02.md",
    content: [
      "### 19:46",
      "",
      "%% project:: JavaScript, Obsidian %%",
      "多项目日志。",
    ].join("\n"),
  });

  assert.deepEqual(entries[0]?.projects, ["JavaScript", "Obsidian"]);
});

test("warns and skips legacy visible project headings", () => {
  const warnings: ProjectLogWarning[] = [];
  const entries = parseDailyNote({
    date: "2026-06-02",
    relativePath: "Daliy/2026-06-02.md",
    content: "### 19:46 [project:: JavaScript]\n旧格式日志",
    warnings,
  });

  assert.deepEqual(entries, []);
  assert.deepEqual(warnings, [
    {
      path: "Daliy/2026-06-02.md",
      message:
        "Legacy visible project marker skipped at 19:46; use %% project:: JavaScript %% under ### 19:46.",
    },
  ]);
});

test("throws on duplicate time headings", () => {
  assert.throws(
    () =>
      parseDailyNote({
        date: "2026-06-02",
        relativePath: "Daliy/2026-06-02.md",
        content: [
          "### 19:46",
          "%% project:: JavaScript %%",
          "第一段",
          "### 19:46",
          "%% project:: Obsidian %%",
          "第二段",
        ].join("\n"),
      }),
    { message: "Duplicate heading: 19:46" },
  );
});

test("throws on project names with reserved characters", () => {
  for (const name of ["Java|Script", "Java#Script", "Java[Script", "Java]Script"]) {
    assert.throws(
      () =>
        parseDailyNote({
          date: "2026-06-02",
          relativePath: "Daliy/2026-06-02.md",
          content: `### 19:46\n%% project:: ${name} %%\n日志`,
        }),
      { message: `Invalid project name: ${name}` },
    );
  }
});

test("creates new project log content with sorted deduped embeds", () => {
  const content = buildProjectLogContent({
    date: "2026-06-02",
    embeds: [
      {
        time: "20:10",
        target: "Daliy/2026-06-02#20:10",
        alias: "2026-06-02 20:10",
      },
      {
        time: "19:46",
        target: "Daliy/2026-06-02#19:46",
        alias: "2026-06-02 19:46",
      },
      {
        time: "19:46",
        target: "Daliy/2026-06-02#19:46",
        alias: "2026-06-02 19:46",
      },
    ],
  });

  assert.equal(
    content,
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
});

test("preserves manual content outside the managed region", () => {
  const existingContent = [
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
  ].join("\n");

  const content = buildProjectLogContent({
    date: "2026-06-02",
    embeds: [
      {
        time: "19:46",
        target: "Daliy/2026-06-02#19:46",
        alias: "2026-06-02 19:46",
      },
    ],
    existingContent,
  });

  assert.equal(
    content,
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
