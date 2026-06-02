import test from "node:test";
import assert from "node:assert/strict";
import {
  createTempVault,
  readVaultFile,
  writeVaultFile,
} from "./harness.mjs";
import { syncProjectLogs } from "../../scripts/project-log-sync/sync.mjs";

test("sync preserves manual notes outside the managed project-log region", async () => {
  const vault = await createTempVault();
  try {
    await writeVaultFile(
      vault.root,
      "Daliy/2026-06-02.md",
      "### 19:46\n%% project:: JavaScript %%\n学习数组和对象。",
    );
    await writeVaultFile(
      vault.root,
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
    );

    const report = await syncProjectLogs({
      vaultRoot: vault.root,
      date: "2026-06-02",
      dryRun: false,
    });

    assert.deepEqual(report.updated, [
      "Project/JavaScript/01-日志/2026-06-02.md",
    ]);
    assert.equal(
      await readVaultFile(
        vault.root,
        "Project/JavaScript/01-日志/2026-06-02.md",
      ),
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
  } finally {
    await vault.cleanup();
  }
});

test("sync reports parser errors without writing project files", async () => {
  const vault = await createTempVault();
  try {
    await writeVaultFile(
      vault.root,
      "Daliy/2026-06-02.md",
      "### 19:46\n%% project:: Java|Script %%\n学习数组和对象。",
    );

    const report = await syncProjectLogs({
      vaultRoot: vault.root,
      date: "2026-06-02",
      dryRun: false,
    });

    assert.equal(report.errors.length, 1);
    assert.match(report.errors[0].message, /Invalid project name/);
    assert.deepEqual(report.created, []);
    assert.deepEqual(report.updated, []);
  } finally {
    await vault.cleanup();
  }
});
