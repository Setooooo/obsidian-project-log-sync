import test from "node:test";
import assert from "node:assert/strict";
import {
  assertMissing,
  createTempVault,
  readVaultFile,
  runCli,
  writeVaultFile,
} from "./harness.mjs";

test("sync creates project logs for single and multi-project daily entries", async () => {
  const vault = await createTempVault();
  try {
    await writeVaultFile(
      vault.root,
      "Daliy/2026-06-02.md",
      [
        "### 19:46",
        "%% project:: JavaScript, Obsidian %%",
        "学习数组和对象。",
        "",
        "### 20:10",
        "%% project:: JavaScript %%",
        "练习数组方法。",
      ].join("\n"),
    );

    const result = await runCli([
      "--vault",
      vault.root,
      "--date",
      "2026-06-02",
    ]);

    assert.equal(result.code, 0, result.stderr);
    assert.match(result.stdout, /created: 2/);

    assert.equal(
      await readVaultFile(
        vault.root,
        "Project/JavaScript/01-日志/2026-06-02.md",
      ),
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

    assert.equal(
      await readVaultFile(
        vault.root,
        "Project/Obsidian/01-日志/2026-06-02.md",
      ),
      [
        "# 2026-06-02",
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

test("dry-run reports planned changes without writing project files", async () => {
  const vault = await createTempVault();
  try {
    await writeVaultFile(
      vault.root,
      "Daliy/2026-06-02.md",
      "### 19:46\n%% project:: JavaScript %%\n学习数组和对象。",
    );

    const result = await runCli([
      "--vault",
      vault.root,
      "--date",
      "2026-06-02",
      "--dry-run",
    ]);

    assert.equal(result.code, 0, result.stderr);
    assert.match(result.stdout, /dry-run: true/);
    assert.match(result.stdout, /would create: 1/);
    await assertMissing(
      vault.root,
      "Project/JavaScript/01-日志/2026-06-02.md",
    );
  } finally {
    await vault.cleanup();
  }
});

test("CLI accepts npm-run Windows compatibility args for date and dry-run", async () => {
  const vault = await createTempVault();
  try {
    await writeVaultFile(
      vault.root,
      "Daliy/2026-06-02.md",
      "### 19:46\n%% project:: JavaScript %%\n学习数组和对象。",
    );

    const result = await runCli(["--vault", vault.root, "2026-06-02"], {
      env: {
        npm_config_dry_run: "true",
      },
    });

    assert.equal(result.code, 0, result.stderr);
    assert.match(result.stdout, /date: 2026-06-02/);
    assert.match(result.stdout, /dry-run: true/);
    assert.match(result.stdout, /would create: 1/);
    await assertMissing(
      vault.root,
      "Project/JavaScript/01-日志/2026-06-02.md",
    );
  } finally {
    await vault.cleanup();
  }
});

test("CLI prints warnings for legacy visible project fields without failing", async () => {
  const vault = await createTempVault();
  try {
    await writeVaultFile(
      vault.root,
      "Daliy/2026-06-02.md",
      "### 19:46 [project:: JavaScript]\n旧格式日志",
    );

    const result = await runCli([
      "--vault",
      vault.root,
      "--date",
      "2026-06-02",
      "--dry-run",
    ]);

    assert.equal(result.code, 0, result.stderr);
    assert.match(result.stdout, /warnings: 1/);
    assert.match(result.stderr, /warning: Daliy\/2026-06-02.md/);
    await assertMissing(
      vault.root,
      "Project/JavaScript/01-日志/2026-06-02.md",
    );
  } finally {
    await vault.cleanup();
  }
});
