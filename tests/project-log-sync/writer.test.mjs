import test from "node:test";
import assert from "node:assert/strict";
import { buildProjectLogContent } from "../../plugins/project-log-sync/src/writer.ts";

test("creates a dated project log with managed embeds sorted by time", () => {
  const content = buildProjectLogContent({
    date: "2026-06-02",
    embeds: [
      {
        time: "20:10",
        target: "Daliy/2026-06-02#20:10 [project:: JavaScript]",
        alias: "2026-06-02 20:10",
      },
      {
        time: "19:46",
        target: "Daliy/2026-06-02#19:46 [project:: JavaScript]",
        alias: "2026-06-02 19:46",
      },
      {
        time: "19:46",
        target: "Daliy/2026-06-02#19:46 [project:: JavaScript]",
        alias: "2026-06-02 19:46",
      },
    ],
    existingContent: "",
  });

  assert.equal(
    content,
    [
      "# 2026-06-02",
      "",
      "<!-- project-log-sync:start -->",
      "![[Daliy/2026-06-02#19:46 [project:: JavaScript]|2026-06-02 19:46]]",
      "",
      "![[Daliy/2026-06-02#20:10 [project:: JavaScript]|2026-06-02 20:10]]",
      "<!-- project-log-sync:end -->",
      "",
    ].join("\n"),
  );
});

test("replaces only the managed region and preserves manual notes", () => {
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
        target: "Daliy/2026-06-02#19:46 [project:: JavaScript]",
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
      "![[Daliy/2026-06-02#19:46 [project:: JavaScript]|2026-06-02 19:46]]",
      "<!-- project-log-sync:end -->",
      "",
      "后续计划",
      "",
    ].join("\n"),
  );
});

test("appends managed region to existing unmarked content instead of replacing it", () => {
  const existingContent = [
    "# 2026-06-02",
    "",
    "manual note that should survive",
    "",
  ].join("\n");

  const content = buildProjectLogContent({
    date: "2026-06-02",
    embeds: [
      {
        time: "19:46",
        target: "Daliy/2026-06-02#19:46 [project:: JavaScript]",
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
      "manual note that should survive",
      "",
      "<!-- project-log-sync:start -->",
      "![[Daliy/2026-06-02#19:46 [project:: JavaScript]|2026-06-02 19:46]]",
      "<!-- project-log-sync:end -->",
      "",
    ].join("\n"),
  );
});
