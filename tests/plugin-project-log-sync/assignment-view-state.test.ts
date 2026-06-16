import assert from "node:assert/strict";
import test from "node:test";

import type { AssignmentState } from "../../plugins/project-log-sync/src/assignment-service.ts";
import {
  assignmentViewReducer,
  createAssignmentViewState,
  type AssignmentViewFile,
} from "../../plugins/project-log-sync/src/assignment-view-state.ts";

function createFile(path: string): AssignmentViewFile {
  const name = path.split("/").at(-1) ?? "";
  const dotIndex = name.lastIndexOf(".");
  return {
    path,
    name,
    extension: dotIndex > 0 ? name.slice(dotIndex + 1) : "",
    basename: dotIndex > 0 ? name.slice(0, dotIndex) : name,
  };
}

function createAssignmentState(): AssignmentState {
  return {
    selectedDate: "2026-06-03",
    filePath: "Daliy/2026-06-03.md",
    originalContent: "### 06:39\n%% project:: JavaScript %%\n测试",
    entries: [
      {
        time: "06:39",
        bodyPreview: "测试",
        projects: ["JavaScript"],
        isLegacy: false,
        headingLineIndex: 0,
        markerLineIndex: 1,
      },
      {
        time: "09:29",
        bodyPreview: "继续测试",
        projects: [],
        isLegacy: false,
        headingLineIndex: 3,
        markerLineIndex: null,
      },
    ],
    projectOptions: ["JavaScript", "Obsidian"],
    errors: [],
    isDirty: false,
  };
}

test("creates an empty assignment view state", () => {
  assert.deepEqual(createAssignmentViewState(), {
    selectedFile: null,
    assignment: null,
    manualProjects: [],
    isApplying: false,
  });
});

test("sets the selected file without replacing the loaded assignment", () => {
  const assignment = createAssignmentState();
  const selectedFile = createFile("Daliy/2026-06-03.md");
  const nextFile = createFile("Daliy/2026-06-04.md");
  const state = assignmentViewReducer(
    assignmentViewReducer(createAssignmentViewState(), {
      type: "set-assignment-state",
      assignment,
    }),
    {
      type: "set-selected-file",
      file: selectedFile,
    },
  );

  const nextState = assignmentViewReducer(state, {
    type: "set-selected-file",
    file: nextFile,
  });

  assert.deepEqual(nextState.selectedFile, nextFile);
  assert.equal(nextState.assignment, assignment);
});

test("sets assignment state and clears applying state", () => {
  const assignment = createAssignmentState();
  const applyingState = assignmentViewReducer(createAssignmentViewState(), {
    type: "begin-apply",
  });

  const nextState = assignmentViewReducer(applyingState, {
    type: "set-assignment-state",
    assignment,
  });

  assert.equal(nextState.assignment, assignment);
  assert.equal(nextState.isApplying, false);
});

test("creates the no daily notes assignment error state", () => {
  const nextState = assignmentViewReducer(createAssignmentViewState(), {
    type: "set-no-daily-notes",
  });

  assert.deepEqual(nextState.assignment, {
    selectedDate: null,
    filePath: null,
    originalContent: "",
    entries: [],
    projectOptions: [],
    errors: ["No daily notes found."],
    isDirty: false,
  });
});

test("updates entry projects immutably and refreshes project options", () => {
  const assignment = createAssignmentState();
  const state = assignmentViewReducer(createAssignmentViewState(), {
    type: "set-assignment-state",
    assignment,
  });

  const nextState = assignmentViewReducer(state, {
    type: "update-entry-projects",
    entryIndex: 1,
    projects: [" TypeScript ", "", "JavaScript", "TypeScript"],
  });

  assert.deepEqual(nextState.assignment?.entries[1]?.projects, [
    "TypeScript",
    "JavaScript",
  ]);
  assert.equal(nextState.assignment?.entries[1]?.dirty, true);
  assert.equal(nextState.assignment?.isDirty, true);
  assert.deepEqual(nextState.assignment?.projectOptions, [
    "JavaScript",
    "Obsidian",
    "TypeScript",
  ]);
  assert.deepEqual(assignment.entries[1]?.projects, []);
  assert.notEqual(nextState.assignment, assignment);
  assert.notEqual(nextState.assignment?.entries, assignment.entries);
});

test("removes a project from an entry through the reducer", () => {
  const state = assignmentViewReducer(createAssignmentViewState(), {
    type: "set-assignment-state",
    assignment: createAssignmentState(),
  });

  const nextState = assignmentViewReducer(state, {
    type: "remove-entry-project",
    entryIndex: 0,
    project: "JavaScript",
  });

  assert.deepEqual(nextState.assignment?.entries[0]?.projects, []);
  assert.equal(nextState.assignment?.entries[0]?.dirty, true);
  assert.equal(nextState.assignment?.isDirty, true);
});

test("adds a manual project and merges it into project options", () => {
  const state = assignmentViewReducer(createAssignmentViewState(), {
    type: "set-assignment-state",
    assignment: createAssignmentState(),
  });

  const nextState = assignmentViewReducer(state, {
    type: "add-manual-project",
    entryIndex: 1,
    project: " TypeScript ",
  });

  assert.deepEqual(nextState.manualProjects, ["TypeScript"]);
  assert.deepEqual(nextState.assignment?.entries[1]?.projects, ["TypeScript"]);
  assert.deepEqual(nextState.assignment?.projectOptions, [
    "JavaScript",
    "Obsidian",
    "TypeScript",
  ]);
});

test("ignores manual projects for missing entries", () => {
  const state = assignmentViewReducer(createAssignmentViewState(), {
    type: "set-assignment-state",
    assignment: createAssignmentState(),
  });

  const nextState = assignmentViewReducer(state, {
    type: "add-manual-project",
    entryIndex: 99,
    project: "TypeScript",
  });

  assert.equal(nextState, state);
});

test("throws for invalid manual projects without changing the previous state", () => {
  const state = assignmentViewReducer(createAssignmentViewState(), {
    type: "set-assignment-state",
    assignment: createAssignmentState(),
  });

  assert.throws(
    () =>
      assignmentViewReducer(state, {
        type: "add-manual-project",
        entryIndex: 1,
        project: "Bad|Project",
      }),
    /Invalid project name: Bad\|Project/,
  );
  assert.deepEqual(state.manualProjects, []);
  assert.deepEqual(state.assignment?.entries[1]?.projects, []);
});

test("tracks applying state and records apply errors", () => {
  const assignment = createAssignmentState();
  const state = assignmentViewReducer(
    assignmentViewReducer(createAssignmentViewState(), {
      type: "set-assignment-state",
      assignment,
    }),
    { type: "begin-apply" },
  );

  assert.equal(state.isApplying, true);

  const nextState = assignmentViewReducer(state, {
    type: "finish-apply-error",
    message: "Project log sync failed.",
  });

  assert.equal(nextState.isApplying, false);
  assert.deepEqual(nextState.assignment?.errors, ["Project log sync failed."]);
});
