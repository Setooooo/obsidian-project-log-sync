import assert from "node:assert/strict";
import test from "node:test";

import {
  buildCandidatePath,
  sanitizeFilenameSuggestion,
  validateFilenameSuggestion,
} from "../../plugins/ai-file-renamer/src/filename.ts";

test("sanitizes AI filename suggestions into basename-only note titles", () => {
  assert.equal(sanitizeFilenameSuggestion(" Project/Plan: draft?.md "), "ProjectPlan draft");
  assert.equal(sanitizeFilenameSuggestion('"Daily Note.md"'), "Daily Note");
});

test("rejects empty, too short, and too long filename suggestions", () => {
  assert.deepEqual(validateFilenameSuggestion(""), {
    ok: false,
    message: "Filename cannot be empty.",
  });
  assert.deepEqual(validateFilenameSuggestion("AI"), {
    ok: false,
    message: "Filename must be at least 4 characters.",
  });
  assert.deepEqual(validateFilenameSuggestion("a".repeat(41)), {
    ok: false,
    message: "Filename must be 40 characters or fewer.",
  });
});

test("rejects names that still contain path or Windows filename separators", () => {
  assert.deepEqual(validateFilenameSuggestion("Project/Plan"), {
    ok: false,
    message: "Filename cannot contain path separators.",
  });
  assert.deepEqual(validateFilenameSuggestion("Project: Plan"), {
    ok: false,
    message: 'Filename cannot contain these characters: \\ / : * ? " < > |',
  });
});

test("builds a markdown candidate path in the original folder", () => {
  assert.equal(
    buildCandidatePath({
      originalPath: "Project/Obsidian/Untitled.md",
      candidateBasename: "AI File Renamer",
      extension: "md",
    }),
    "Project/Obsidian/AI File Renamer.md",
  );
});

