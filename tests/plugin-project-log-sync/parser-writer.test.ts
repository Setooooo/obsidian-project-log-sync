import test from "node:test";
import assert from "node:assert/strict";
import { buildProjectLogContent } from "../../plugins/project-log-sync/src/writer.ts";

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
