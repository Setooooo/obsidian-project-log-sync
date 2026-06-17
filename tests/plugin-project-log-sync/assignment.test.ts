import assert from "node:assert/strict";
import test from "node:test";

import {
  applyDailyNoteAssignments,
  getAssignmentEntries,
  parseDailyNoteGrammar,
} from "../../plugins/project-log-sync/src/daily-note-grammar.ts";

test("parses time blocks with hidden, missing, and legacy project assignments", () => {
  const entries = getAssignmentEntries(
    parseDailyNoteGrammar({
      content: [
        "### 08:10",
        "%% project:: JavaScript, Obsidian %%",
        "学习数组。",
        "",
        "继续练习。",
        "",
        "### 09:20",
        "没有项目的普通日志。",
        "",
        "### 10:30 [project:: TypeScript]",
        "旧格式日志。",
      ].join("\n"),
    }),
  );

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
        bodyPreview: "学习数组。\n继续练习。",
        projects: ["JavaScript", "Obsidian"],
        isLegacy: false,
      },
      {
        time: "09:20",
        bodyPreview: "没有项目的普通日志。",
        projects: [],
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
});

test("throws when assignment headings duplicate a time", () => {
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

test("throws when assignment projects contain reserved characters", () => {
  assert.throws(
    () => {
      const grammar = parseDailyNoteGrammar({
        content: "### 08:10\n%% project:: Java#Script %%\n日志",
      });
      getAssignmentEntries(grammar);
    },
    { message: "Invalid project name: Java#Script" },
  );
});

test("applies new, updated, empty, and legacy assignments without changing body text", () => {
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
  const entries = getAssignmentEntries(parseDailyNoteGrammar({ content: originalContent }));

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
