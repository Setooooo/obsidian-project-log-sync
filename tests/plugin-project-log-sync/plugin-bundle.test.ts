import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("plugin bundle does not dynamically import Obsidian", async () => {
  const bundle = await readFile(".obsidian/plugins/project-log-sync/main.js", "utf8");

  assert.doesNotMatch(bundle, /import\(["']obsidian["']\)/);
});
