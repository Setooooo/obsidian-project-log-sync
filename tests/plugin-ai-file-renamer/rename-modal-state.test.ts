import assert from "node:assert/strict";
import test from "node:test";

import { getRenameModalValidation } from "../../plugins/ai-file-renamer/src/rename-modal-state.ts";

const file = {
  path: "Project/Obsidian/Untitled.md",
  name: "Untitled.md",
  basename: "Untitled",
  extension: "md",
};

test("rename modal validation allows a valid unique filename", () => {
  assert.deepEqual(
    getRenameModalValidation({
      file,
      candidate: "AI File Renamer",
      pathExists: () => false,
    }),
    {
      canApply: true,
      message: "",
    },
  );
});

test("rename modal validation disables apply for invalid filenames", () => {
  assert.deepEqual(
    getRenameModalValidation({
      file,
      candidate: "AI",
    }),
    {
      canApply: false,
      message: "Filename must be at least 4 characters.",
    },
  );
});

test("rename modal validation disables apply for existing target paths", () => {
  assert.deepEqual(
    getRenameModalValidation({
      file,
      candidate: "Existing Note",
      pathExists: (path) => path === "Project/Obsidian/Existing Note.md",
    }),
    {
      canApply: false,
      message: "A file already exists at Project/Obsidian/Existing Note.md.",
    },
  );
});

