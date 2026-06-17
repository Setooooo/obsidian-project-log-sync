import test from "node:test";
import assert from "node:assert/strict";
import {
  getProjectLogEntries,
  parseDailyNoteGrammar,
} from "../../plugins/project-log-sync/src/daily-note-grammar.ts";

test("parses hidden project markers after time headings into project log entries", () => {
  const grammar = parseDailyNoteGrammar({
    content: [
      "### 19:46",
      "",
      "%% project:: JavaScript, Obsidian %%",
      "我今天学习 JavaScript：数组、对象，以及它们的操作方法。",
      "",
      "### 20:10",
      "这是没有项目归属的普通日志。",
    ].join("\n"),
  });
  const entries = getProjectLogEntries(grammar, {
    date: "2026-06-02",
    relativePath: "Daliy/2026-06-02.md",
  });

  assert.deepEqual(entries, [
    {
      date: "2026-06-02",
      relativePath: "Daliy/2026-06-02.md",
      time: "19:46",
      heading: "19:46",
      projects: ["JavaScript", "Obsidian"],
      embedTarget: "Daliy/2026-06-02#19:46",
      alias: "2026-06-02 19:46",
    },
  ]);
});

test("throws when project names contain reserved characters", () => {
  assert.throws(
    () => {
      const grammar = parseDailyNoteGrammar({
        content: "### 19:46\n%% project:: Java|Script %%\n日志",
      });
      getProjectLogEntries(grammar, {
        date: "2026-06-02",
        relativePath: "Daliy/2026-06-02.md",
      });
    },
    /Invalid project name/,
  );
});

test("throws when duplicate time headings would create ambiguous embeds", () => {
  assert.throws(
    () =>
      parseDailyNoteGrammar({
        content: [
          "### 19:46",
          "%% project:: JavaScript %%",
          "第一段",
          "### 19:46",
          "%% project:: JavaScript %%",
          "第二段",
        ].join("\n"),
      }),
    /Duplicate heading/,
  );
});

test("warns and skips legacy visible project fields", () => {
  const warnings = [];
  const grammar = parseDailyNoteGrammar({
    content: "### 19:46 [project:: JavaScript]\n旧格式日志",
  });
  const entries = getProjectLogEntries(grammar, {
    date: "2026-06-02",
    relativePath: "Daliy/2026-06-02.md",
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
