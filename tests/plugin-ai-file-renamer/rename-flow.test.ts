import assert from "node:assert/strict";
import test from "node:test";

import {
  runAiFileRenameCommand,
  type AiFileRenamerRuntime,
} from "../../plugins/ai-file-renamer/src/rename-flow.ts";
import { DEFAULT_SETTINGS } from "../../plugins/ai-file-renamer/src/settings-data.ts";

type TestFile = {
  path: string;
  name: string;
  basename: string;
  extension: string;
};

function file(path: string): TestFile {
  const name = path.split("/").at(-1) ?? "";
  const dotIndex = name.lastIndexOf(".");
  return {
    path,
    name,
    basename: dotIndex > 0 ? name.slice(0, dotIndex) : name,
    extension: dotIndex > 0 ? name.slice(dotIndex + 1) : "",
  };
}

function createRuntime(
  overrides: Partial<AiFileRenamerRuntime<TestFile>> = {},
): {
  runtime: AiFileRenamerRuntime<TestFile>;
  notices: string[];
  renamed: { file: TestFile; newPath: string }[];
  activeFile: TestFile | null;
} {
  const notices: string[] = [];
  const renamed: { file: TestFile; newPath: string }[] = [];
  const state = {
    activeFile: file("Project/Obsidian/Untitled.md") as TestFile | null,
  };
  const runtime: AiFileRenamerRuntime<TestFile> = {
    settings: {
      ...DEFAULT_SETTINGS,
      baseUrl: "https://example.test/v1",
      apiKey: "secret",
      model: "test-model",
      maxContentCharacters: 12,
    },
    getActiveFile: () => state.activeFile,
    readFile: async () => "Plugin notes",
    suggestFilename: async () => "AI File Renamer",
    confirmRename: async () => ({ action: "apply", basename: "AI File Renamer" }),
    pathExists: () => false,
    renameFile: async (targetFile, newPath) => {
      renamed.push({ file: targetFile, newPath });
    },
    notice: (message) => notices.push(message),
    ...overrides,
  };

  return {
    runtime,
    notices,
    renamed,
    get activeFile() {
      return state.activeFile;
    },
    set activeFile(value: TestFile | null) {
      state.activeFile = value;
    },
  };
}

test("stops when there is no active file", async () => {
  const harness = createRuntime({
    getActiveFile: () => null,
  });

  await runAiFileRenameCommand(harness.runtime);

  assert.deepEqual(harness.notices, ["AI File Renamer: no active file."]);
  assert.deepEqual(harness.renamed, []);
});

test("stops for non-Markdown files", async () => {
  const harness = createRuntime({
    getActiveFile: () => file("Project/diagram.canvas"),
  });

  await runAiFileRenameCommand(harness.runtime);

  assert.deepEqual(harness.notices, ["AI File Renamer: only Markdown files are supported."]);
});

test("stops when API settings are incomplete", async () => {
  const harness = createRuntime({
    settings: {
      ...DEFAULT_SETTINGS,
      baseUrl: "https://example.test/v1",
      apiKey: "",
      model: "",
      maxContentCharacters: 12000,
    },
  });

  await runAiFileRenameCommand(harness.runtime);

  assert.deepEqual(harness.notices, ["AI File Renamer: configure Base URL, API key, and model first."]);
});

test("truncates oversized note content and continues", async () => {
  const calls: { content: string; truncated: boolean }[] = [];
  const harness = createRuntime({
    readFile: async () => "0123456789abcdef",
    suggestFilename: async ({ content, truncated }) => {
      calls.push({ content, truncated });
      return "AI File Renamer";
    },
  });

  await runAiFileRenameCommand(harness.runtime);

  assert.deepEqual(calls, [{ content: "0123456789ab", truncated: true }]);
  assert.deepEqual(harness.notices, ["AI File Renamer: note content was truncated before sending."]);
  assert.equal(harness.renamed[0]?.newPath, "Project/Obsidian/AI File Renamer.md");
});

test("uses the edited confirmation basename when applying rename", async () => {
  const harness = createRuntime({
    confirmRename: async () => ({ action: "apply", basename: "Edited Name" }),
  });

  await runAiFileRenameCommand(harness.runtime);

  assert.equal(harness.renamed[0]?.newPath, "Project/Obsidian/Edited Name.md");
});

test("blocks same-folder filename conflicts", async () => {
  const harness = createRuntime({
    confirmRename: async () => ({ action: "apply", basename: "Existing Note" }),
    pathExists: (path) => path === "Project/Obsidian/Existing Note.md",
  });

  await runAiFileRenameCommand(harness.runtime);

  assert.deepEqual(harness.notices, ["AI File Renamer: a file already exists at Project/Obsidian/Existing Note.md."]);
  assert.deepEqual(harness.renamed, []);
});

test("renames the original file even if active file changes while waiting", async () => {
  const harness = createRuntime({
    suggestFilename: async () => {
      harness.activeFile = file("Project/Obsidian/Other.md");
      return "AI File Renamer";
    },
  });

  await runAiFileRenameCommand(harness.runtime);

  assert.equal(harness.renamed[0]?.file.path, "Project/Obsidian/Untitled.md");
  assert.equal(harness.renamed[0]?.newPath, "Project/Obsidian/AI File Renamer.md");
});
