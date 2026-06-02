import assert from "node:assert/strict";
import test from "node:test";

import { createActiveFile, createHarnessVault } from "./harness.ts";

test("createActiveFile derives TFile-like path parts", () => {
  assert.deepEqual(createActiveFile("Daliy/2026-06-02.md"), {
    path: "Daliy/2026-06-02.md",
    name: "2026-06-02.md",
    extension: "md",
    basename: "2026-06-02",
  });
});

test("vault creates and reads files", async () => {
  const { vault, readVaultFile } = createHarnessVault();
  await vault.createFolder("Project");
  await vault.createFolder("Project/JavaScript");
  await vault.createFolder("Project/JavaScript/01-日志");

  const file = await vault.create("Project/JavaScript/01-日志/2026-06-02.md", "# Log");

  assert.equal(file.path, "Project/JavaScript/01-日志/2026-06-02.md");
  assert.equal(await vault.read(file), "# Log");
  assert.equal(await readVaultFile("Project/JavaScript/01-日志/2026-06-02.md"), "# Log");
});

test("vault process updates an existing file", async () => {
  const { vault, readVaultFile } = createHarnessVault({
    "Daliy/2026-06-02.md": "first",
  });
  const file = createActiveFile("Daliy/2026-06-02.md");

  const updated = await vault.process(file, (content) => `${content}\nsecond`);

  assert.equal(updated, "first\nsecond");
  assert.equal(await readVaultFile("Daliy/2026-06-02.md"), "first\nsecond");
});

test("vault create fails when a file already exists", async () => {
  const { vault } = createHarnessVault({
    "Daliy/2026-06-02.md": "existing",
  });

  await assert.rejects(
    () => vault.create("Daliy/2026-06-02.md", "replacement"),
    /already exists/i,
  );
});

test("vault create fails when the parent folder is missing", async () => {
  const { vault } = createHarnessVault();

  await assert.rejects(
    () => vault.create("Project/JavaScript/01-日志/2026-06-02.md", "# Log"),
    /parent folder does not exist/i,
  );
});

test("vault createFolder fails when a folder already exists", async () => {
  const { vault } = createHarnessVault();

  await vault.createFolder("Project");
  await assert.rejects(
    () => vault.createFolder("Project"),
    /folder already exists/i,
  );
});

test("vault process fails when a file is missing", async () => {
  const { vault } = createHarnessVault();
  const file = createActiveFile("Daliy/2026-06-02.md");

  await assert.rejects(
    () => vault.process(file, (content) => content),
    /does not exist|missing/i,
  );
});

test("getAbstractFileByPath returns a file-like object for existing files", () => {
  const { vault } = createHarnessVault({
    "Daliy/2026-06-02.md": "daily",
  });

  assert.deepEqual(vault.getAbstractFileByPath("Daliy/2026-06-02.md"), {
    path: "Daliy/2026-06-02.md",
    name: "2026-06-02.md",
    extension: "md",
    basename: "2026-06-02",
  });
  assert.equal(vault.getAbstractFileByPath("Daliy/2026-06-03.md"), null);
});

test("vault normalizes backslash paths", async () => {
  const { vault, readVaultFile, writeVaultFile } = createHarnessVault({
    "Daliy\\2026-06-02.md": "daily",
  });

  assert.equal(await readVaultFile("Daliy/2026-06-02.md"), "daily");

  await vault.createFolder("Project");
  await vault.createFolder("Project/JavaScript");
  await vault.createFolder("Project/JavaScript/01-日志");
  await writeVaultFile("Project\\JavaScript\\01-日志\\2026-06-02.md", "# Log");
  assert.equal(
    await vault.read(createActiveFile("Project/JavaScript/01-日志/2026-06-02.md")),
    "# Log",
  );
});
