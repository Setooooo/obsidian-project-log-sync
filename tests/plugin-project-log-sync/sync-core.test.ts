import assert from "node:assert/strict";
import test from "node:test";

import type { ProjectLogSyncSettings } from "../../plugins/project-log-sync/src/settings.ts";
import {
  syncDailyNoteProjectLogs,
  type ProjectLogTargetStore,
} from "../../plugins/project-log-sync/src/sync-core.ts";

const settings: ProjectLogSyncSettings = {
  dailyFolder: "Daliy",
  projectRootFolder: "Project",
  projectLogFolder: "01-日志",
};

test("sync core updates project logs through a storage adapter", async () => {
  const files = new Map<string, string>([
    [
      "Project/JavaScript/01-日志/2026-06-02.md",
      [
        "# 2026-06-02",
        "",
        "手写复盘",
        "",
        "<!-- project-log-sync:start -->",
        "![[old]]",
        "<!-- project-log-sync:end -->",
        "",
      ].join("\n"),
    ],
  ]);
  const writes: string[] = [];
  const targetStore: ProjectLogTargetStore = {
    async read(path) {
      return {
        path,
        exists: files.has(path),
        content: files.get(path) ?? "",
      };
    },
    async write(snapshot, buildContent) {
      files.set(snapshot.path, buildContent(snapshot.content));
      writes.push(snapshot.path);
    },
  };

  const report = await syncDailyNoteProjectLogs({
    date: "2026-06-02",
    dailyPath: "Daliy/2026-06-02.md",
    dailyContent: "### 19:46\n%% project:: JavaScript %%\n学习数组和对象。",
    settings,
    targetStore,
  });

  assert.deepEqual(report.updated, ["Project/JavaScript/01-日志/2026-06-02.md"]);
  assert.deepEqual(writes, ["Project/JavaScript/01-日志/2026-06-02.md"]);
  assert.equal(
    files.get("Project/JavaScript/01-日志/2026-06-02.md"),
    [
      "# 2026-06-02",
      "",
      "手写复盘",
      "",
      "<!-- project-log-sync:start -->",
      "![[Daliy/2026-06-02#19:46|2026-06-02 19:46]]",
      "<!-- project-log-sync:end -->",
      "",
    ].join("\n"),
  );
});
