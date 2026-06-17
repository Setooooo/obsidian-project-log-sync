import assert from "node:assert/strict";
import test from "node:test";

import {
  applyDailyNoteAssignments,
  getAssignmentEntries,
  getProjectLogEntries,
  normalizeProjectName,
  parseDailyNoteGrammar,
  parseProjectList,
  type DailyAssignmentEntry,
  type ProjectLogWarning,
} from "../../plugins/project-log-sync/src/daily-note-grammar.ts";

test("parses exact time headings into project log entries", () => {
  const grammar = parseDailyNoteGrammar({
    content: [
      "### 19:46",
      "",
      "%% project:: JavaScript, Obsidian %%",
      "我今天学习 JavaScript。",
      "",
      "### 20:10",
      "这是没有项目归属的普通日志。",
    ].join("\n"),
  });

  assert.deepEqual(
    getProjectLogEntries(grammar, {
      date: "2026-06-02",
      relativePath: "Daliy/2026-06-02.md",
    }),
    [
      {
        date: "2026-06-02",
        relativePath: "Daliy/2026-06-02.md",
        time: "19:46",
        heading: "19:46",
        projects: ["JavaScript", "Obsidian"],
        embedTarget: "Daliy/2026-06-02#19:46",
        alias: "2026-06-02 19:46",
      },
    ],
  );
});

test("skips legacy headings for project logs and emits the legacy warning", () => {
  const warnings: ProjectLogWarning[] = [];
  const grammar = parseDailyNoteGrammar({
    content: "### 19:46 [project:: JavaScript]\n旧格式日志",
  });

  assert.deepEqual(
    getProjectLogEntries(grammar, {
      date: "2026-06-02",
      relativePath: "Daliy/2026-06-02.md",
      warnings,
    }),
    [],
  );
  assert.deepEqual(warnings, [
    {
      path: "Daliy/2026-06-02.md",
      message:
        "Legacy visible project marker skipped at 19:46; use %% project:: JavaScript %% under ### 19:46.",
    },
  ]);
});

test("keeps legacy headings for assignment entries and applies them as hidden markers", () => {
  const originalContent = [
    "### 08:10",
    "学习数组。",
    "",
    "### 09:20",
    "",
    "%% project:: JavaScript %%",
    "继续练习。",
    "",
    "### 10:30 [project:: TypeScript]",
    "旧格式日志。",
    "",
  ].join("\n");
  const grammar = parseDailyNoteGrammar({ content: originalContent });
  const entries = getAssignmentEntries(grammar);

  assert.deepEqual(
    entries.map(({ time, bodyPreview, projects, isLegacy }) => ({
      time,
      bodyPreview,
      projects,
      isLegacy,
    })),
    [
      {
        time: "08:10",
        bodyPreview: "学习数组。",
        projects: [],
        isLegacy: false,
      },
      {
        time: "09:20",
        bodyPreview: "继续练习。",
        projects: ["JavaScript"],
        isLegacy: false,
      },
      {
        time: "10:30",
        bodyPreview: "旧格式日志。",
        projects: ["TypeScript"],
        isLegacy: true,
      },
    ],
  );

  assert.equal(
    applyDailyNoteAssignments({
      originalContent,
      entries: [
        { ...entries[0], projects: ["JavaScript", "Obsidian"] },
        { ...entries[1], projects: [] },
        { ...entries[2], projects: ["TypeScript", "Obsidian"] },
      ],
    }),
    [
      "### 08:10",
      "%% project:: JavaScript, Obsidian %%",
      "学习数组。",
      "",
      "### 09:20",
      "",
      "继续练习。",
      "",
      "### 10:30",
      "%% project:: TypeScript, Obsidian %%",
      "旧格式日志。",
      "",
    ].join("\n"),
  );
});

test("body preview skips hidden markers and empty lines up to the preview limit", () => {
  const grammar = parseDailyNoteGrammar({
    content: [
      "### 08:10",
      "",
      "%% project:: JavaScript %%",
      "",
      "第一行",
      "第二行",
      "",
      "第三行",
      "第四行",
    ].join("\n"),
  });

  assert.equal(getAssignmentEntries(grammar)[0]?.bodyPreview, "第一行\n第二行\n第三行");
});

test("throws when duplicate assignment or project-log headings share a time", () => {
  assert.throws(
    () =>
      parseDailyNoteGrammar({
        content: [
          "### 08:10",
          "%% project:: JavaScript %%",
          "第一段",
          "",
          "### 08:10",
          "%% project:: Obsidian %%",
          "第二段",
        ].join("\n"),
      }),
    { message: "Duplicate heading: 08:10" },
  );
});

test("rejects reserved project characters and deduplicates project lists", () => {
  assert.deepEqual(parseProjectList(" JavaScript, , Obsidian, JavaScript "), [
    "JavaScript",
    "Obsidian",
  ]);
  assert.equal(normalizeProjectName("  JavaScript  "), "JavaScript");

  for (const name of ["Java|Script", "Java#Script", "Java[Script", "Java]Script"]) {
    assert.throws(() => normalizeProjectName(name), {
      message: `Invalid project name: ${name}`,
    });
  }
});

test("validates assignment entries before applying them", () => {
  const originalContent = "### 08:10\n日志";
  const entry: DailyAssignmentEntry = getAssignmentEntries(
    parseDailyNoteGrammar({ content: originalContent }),
  )[0];

  assert.throws(
    () =>
      applyDailyNoteAssignments({
        originalContent,
        entries: [
          { ...entry, projects: ["JavaScript"] },
          { ...entry, projects: ["Obsidian"] },
        ],
      }),
    { message: "Duplicate heading: 08:10" },
  );
});
