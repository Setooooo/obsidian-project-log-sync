import { buildProjectLogContent } from "../../../plugins/project-log-sync/src/writer";

const existingContent = [
  "# 2026-06-02",
  "",
  "手写复盘：今天意识到学习需要更多练习。",
  "",
  "<!-- project-log-sync:start -->",
  "![[old-link]]",
  "<!-- project-log-sync:end -->",
  "",
  "明天计划：做一个小练习。",
  "",
].join("\n");

const content = buildProjectLogContent({
  date: "2026-06-02",
  existingContent,
  embeds: [
    {
      time: "20:46",
      target: "Daliy/2026-06-02#20:46",
      alias: "2026-06-02 20:46",
    },
    {
      time: "19:46",
      target: "Daliy/2026-06-02#19:46",
      alias: "2026-06-02 19:46",
    },
  ],
});

console.log("Existing project log:");
console.log(existingContent);
console.log("\nGenerated project log:");
console.log(content);
