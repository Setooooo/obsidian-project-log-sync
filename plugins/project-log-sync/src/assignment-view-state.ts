import type { DailyAssignmentEntry } from "./daily-note-grammar";
import type { AssignmentState } from "./assignment-service";
import { normalizeProjectName } from "./daily-note-grammar";

export type EditableAssignmentEntry = DailyAssignmentEntry & {
  dirty?: boolean;
};

export interface AssignmentViewAssignmentState
  extends Omit<AssignmentState, "entries"> {
  entries: EditableAssignmentEntry[];
}

export type AssignmentViewFile = {
  path: string;
  name: string;
  extension: string;
  basename: string;
};

export interface AssignmentViewState {
  selectedFile: AssignmentViewFile | null;
  assignment: AssignmentViewAssignmentState | null;
  manualProjects: string[];
  isApplying: boolean;
}

export type AssignmentViewAction =
  | { type: "set-selected-file"; file: AssignmentViewFile | null }
  | { type: "set-assignment-state"; assignment: AssignmentState }
  | { type: "set-no-daily-notes" }
  | { type: "update-entry-projects"; entryIndex: number; projects: string[] }
  | { type: "remove-entry-project"; entryIndex: number; project: string }
  | { type: "add-manual-project"; entryIndex: number; project: string }
  | { type: "begin-apply" }
  | { type: "finish-apply-success" }
  | { type: "finish-apply-error"; message: string };

export function createAssignmentViewState(): AssignmentViewState {
  return {
    selectedFile: null,
    assignment: null,
    manualProjects: [],
    isApplying: false,
  };
}

export function assignmentViewReducer(
  state: AssignmentViewState,
  action: AssignmentViewAction,
): AssignmentViewState {
  switch (action.type) {
    case "set-selected-file":
      return {
        ...state,
        selectedFile: action.file,
      };

    case "set-assignment-state":
      return {
        ...state,
        assignment: action.assignment,
        isApplying: false,
      };

    case "set-no-daily-notes":
      return {
        ...state,
        assignment: createNoDailyNotesState(),
        isApplying: false,
      };

    case "update-entry-projects":
      return updateEntryProjects(state, action.entryIndex, action.projects);

    case "remove-entry-project":
      return removeEntryProject(state, action.entryIndex, action.project);

    case "add-manual-project":
      return addManualProject(state, action.entryIndex, action.project);

    case "begin-apply":
      return {
        ...state,
        isApplying: true,
      };

    case "finish-apply-success":
      return {
        ...state,
        isApplying: false,
      };

    case "finish-apply-error":
      return {
        ...state,
        assignment: state.assignment
          ? {
              ...state.assignment,
              errors: [action.message],
            }
          : state.assignment,
        isApplying: false,
      };
  }
}

function createNoDailyNotesState(): AssignmentViewAssignmentState {
  return {
    selectedDate: null,
    filePath: null,
    originalContent: "",
    entries: [],
    projectOptions: [],
    errors: ["No daily notes found."],
    isDirty: false,
  };
}

function addManualProject(
  state: AssignmentViewState,
  entryIndex: number,
  project: string,
): AssignmentViewState {
  const normalizedProject = normalizeProjectName(project);
  if (normalizedProject.length === 0) {
    return state;
  }

  const entry = state.assignment?.entries[entryIndex];
  if (!entry) {
    return state;
  }

  const nextState = updateEntryProjects(state, entryIndex, [
    ...entry.projects,
    normalizedProject,
  ]);

  return {
    ...nextState,
    manualProjects: uniqueSorted([...nextState.manualProjects, normalizedProject]),
  };
}

function removeEntryProject(
  state: AssignmentViewState,
  entryIndex: number,
  project: string,
): AssignmentViewState {
  const entry = state.assignment?.entries[entryIndex];
  if (!entry) {
    return state;
  }

  return updateEntryProjects(
    state,
    entryIndex,
    entry.projects.filter((value) => value !== project),
  );
}

function updateEntryProjects(
  state: AssignmentViewState,
  entryIndex: number,
  projects: string[],
): AssignmentViewState {
  if (!state.assignment || !state.assignment.entries[entryIndex]) {
    return state;
  }

  const normalizedProjects = normalizeProjectList(projects);
  const nextEntries = state.assignment.entries.map((entry, index) =>
    index === entryIndex
      ? {
          ...entry,
          projects: normalizedProjects,
          dirty: true,
        }
      : entry,
  );

  return {
    ...state,
    assignment: {
      ...state.assignment,
      entries: nextEntries,
      isDirty: true,
      projectOptions: uniqueSorted([
        ...state.assignment.projectOptions,
        ...normalizedProjects,
      ]),
    },
  };
}

function normalizeProjectList(projects: string[]): string[] {
  const normalizedProjects: string[] = [];
  const seen = new Set<string>();

  for (const project of projects) {
    const normalizedProject = normalizeProjectName(project);
    if (normalizedProject.length === 0 || seen.has(normalizedProject)) {
      continue;
    }

    seen.add(normalizedProject);
    normalizedProjects.push(normalizedProject);
  }

  return normalizedProjects;
}

function uniqueSorted(projects: string[]): string[] {
  return [...new Set(projects)].sort((a, b) => a.localeCompare(b));
}
