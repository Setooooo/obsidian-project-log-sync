import {
  getProjectLogEntries,
  parseDailyNoteGrammar,
} from "../../../plugins/project-log-sync/src/daily-note-grammar";

const daily = [
  "### 19:46",
  "%% project:: JavaScript, Obsidian %%",
  "我今天学习 JavaScript：数组、对象，以及它们的操作方法。",
  "",
  "### 20:46",
  "%% project:: JavaScript %%",
  "我完成了 How to code 的课程，并记录学习反思。",
].join("\n");

const warnings: { path: string; message: string }[] = [];
const grammar = parseDailyNoteGrammar({ content: daily });
const entries = getProjectLogEntries(grammar, {
  date: "2026-06-02",
  relativePath: "Daliy/2026-06-02.md",
  warnings,
});

console.log("Daily Markdown:");
console.log(daily);
console.log("\nParsed entries:");
console.log(JSON.stringify(entries, null, 2));
console.log("\nWarnings:");
console.log(JSON.stringify(warnings, null, 2));
