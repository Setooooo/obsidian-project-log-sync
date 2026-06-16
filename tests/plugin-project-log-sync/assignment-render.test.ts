import assert from "node:assert/strict";
import test from "node:test";

import { getAssignmentRenderPlan } from "../../plugins/project-log-sync/src/assignment-render.ts";
import type { AssignmentState } from "../../plugins/project-log-sync/src/assignment-service.ts";

test("keeps panel actions visible when assignment state has errors", () => {
  const state: AssignmentState = {
    selectedDate: "2026-06-03",
    filePath: "Daliy/2026-06-03.md",
    originalContent: "### 06:39\n测试",
    entries: [],
    projectOptions: [],
    errors: ["Daily note changed outside the assignment panel. Reload before applying."],
    isDirty: true,
  };

  assert.deepEqual(getAssignmentRenderPlan(state), {
    showEntries: false,
    showActions: true,
    canApply: false,
  });
});

test("allows apply action without dirty assignments so existing markers can be synced", () => {
  const state: AssignmentState = {
    selectedDate: "2026-06-03",
    filePath: "Daliy/2026-06-03.md",
    originalContent: "### 06:39\n%% project:: JavaScript %%\n测试",
    entries: [],
    projectOptions: ["JavaScript"],
    errors: [],
    isDirty: false,
  };

  assert.equal(getAssignmentRenderPlan(state).canApply, true);
});

test("disables apply action while assignment changes are applying", () => {
  const state: AssignmentState = {
    selectedDate: "2026-06-03",
    filePath: "Daliy/2026-06-03.md",
    originalContent: "### 06:39\n%% project:: JavaScript %%\n测试",
    entries: [],
    projectOptions: ["JavaScript"],
    errors: [],
    isDirty: true,
  };

  assert.deepEqual(getAssignmentRenderPlan(state, { isApplying: true }), {
    showEntries: true,
    showActions: true,
    canApply: false,
  });
});
