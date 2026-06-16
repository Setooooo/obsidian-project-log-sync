import assert from "node:assert/strict";
import test from "node:test";

import {
  normalizeProjectName,
  parseHiddenProjectMarker,
  parseLegacyProjectHeading,
  parseProjectList,
  parseTimeHeading,
} from "../../plugins/project-log-sync/src/daily-note-rules.ts";

test("parses exact time headings", () => {
  assert.equal(parseTimeHeading("### 06:39"), "06:39");
  assert.equal(parseTimeHeading("### 23:59  "), "23:59");
  assert.equal(parseTimeHeading("## 06:39"), null);
  assert.equal(parseTimeHeading("### 06:39 [project:: JavaScript]"), null);
});

test("parses legacy visible project headings", () => {
  assert.deepEqual(parseLegacyProjectHeading("### 06:39 [project:: JavaScript, Obsidian]"), {
    time: "06:39",
    projectList: "JavaScript, Obsidian",
  });
  assert.equal(parseLegacyProjectHeading("### 06:39"), null);
});

test("parses hidden project markers", () => {
  assert.equal(parseHiddenProjectMarker("%% project:: JavaScript, Obsidian %%"), "JavaScript, Obsidian");
  assert.equal(parseHiddenProjectMarker(" %% project:: JavaScript %% "), null);
  assert.equal(parseHiddenProjectMarker("project:: JavaScript"), null);
});

test("normalizes, filters, and deduplicates project lists", () => {
  assert.deepEqual(parseProjectList(" JavaScript, , Obsidian, JavaScript "), [
    "JavaScript",
    "Obsidian",
  ]);
  assert.equal(normalizeProjectName("  JavaScript  "), "JavaScript");
});

test("rejects project names with reserved characters", () => {
  for (const name of ["Java|Script", "Java#Script", "Java[Script", "Java]Script"]) {
    assert.throws(() => normalizeProjectName(name), {
      message: `Invalid project name: ${name}`,
    });
  }
});
