import {
  ButtonComponent,
  DropdownComponent,
  TextComponent,
} from "obsidian";
import type { AssignmentRenderPlan } from "./assignment-render";
import type { DailyAssignmentEntry } from "./daily-note-grammar";
import type {
  AssignmentViewFile,
  AssignmentViewState,
  EditableAssignmentEntry,
} from "./assignment-view-state";

export interface AssignmentViewRendererCallbacks {
  onSelectFile(file: AssignmentViewFile): void;
  onReload(): void;
  onOpenDailyNote(): void;
  onApply(): void;
  onUpdateEntryProjects(entryIndex: number, projects: string[]): void;
  onRemoveEntryProject(entryIndex: number, project: string): void;
  onAddManualProject(entryIndex: number, project: string): void;
}

export interface RenderAssignmentViewOptions {
  containerEl: HTMLElement;
  state: AssignmentViewState;
  dailyFiles: AssignmentViewFile[];
  renderPlan: AssignmentRenderPlan;
  callbacks: AssignmentViewRendererCallbacks;
}

export function renderAssignmentView({
  containerEl,
  state,
  dailyFiles,
  renderPlan,
  callbacks,
}: RenderAssignmentViewOptions): void {
  containerEl.empty();
  containerEl.addClass("project-log-assignment-view");

  renderHeader(containerEl, state, dailyFiles, callbacks);
  renderErrors(containerEl, state);

  if (renderPlan.showEntries) {
    renderEntries(containerEl, state, callbacks);
  }
  if (renderPlan.showActions) {
    renderActions(containerEl, renderPlan, callbacks);
  }
}

function renderHeader(
  containerEl: HTMLElement,
  state: AssignmentViewState,
  dailyFiles: AssignmentViewFile[],
  callbacks: AssignmentViewRendererCallbacks,
): void {
  const headerEl = containerEl.createEl("div", {
    cls: "project-log-assignment-header",
  });
  headerEl.createEl("h2", { text: "项目日志归属" });

  const controlsEl = headerEl.createEl("div", {
    cls: "project-log-assignment-date-row",
  });

  const dropdown = new DropdownComponent(controlsEl);
  if (dailyFiles.length === 0) {
    dropdown.addOption("", "No daily notes");
    dropdown.setDisabled(true);
  }

  for (const file of dailyFiles) {
    dropdown.addOption(file.path, file.basename);
  }

  if (state.selectedFile) {
    dropdown.setValue(state.selectedFile.path);
  }

  dropdown.onChange((path) => {
    const nextFile = dailyFiles.find((file) => file.path === path);
    if (!nextFile) {
      return;
    }
    callbacks.onSelectFile(nextFile);
  });

  const metaEl = headerEl.createEl("div", {
    cls: "project-log-assignment-meta",
    text: state.assignment?.filePath ?? "No daily note selected",
  });
  if (state.assignment?.isDirty) {
    metaEl.createEl("span", {
      cls: "project-log-assignment-dirty",
      text: " Unsaved changes",
    });
  }
}

function renderErrors(
  containerEl: HTMLElement,
  state: AssignmentViewState,
): void {
  if (!state.assignment || state.assignment.errors.length === 0) {
    return;
  }

  const errorsEl = containerEl.createEl("div", {
    cls: "project-log-assignment-errors",
  });
  for (const error of state.assignment.errors) {
    errorsEl.createEl("div", { text: error });
  }
}

function renderEntries(
  containerEl: HTMLElement,
  state: AssignmentViewState,
  callbacks: AssignmentViewRendererCallbacks,
): void {
  const listEl = containerEl.createEl("div", {
    cls: "project-log-assignment-list",
  });

  if (!state.assignment || state.assignment.entries.length === 0) {
    listEl.createEl("p", {
      cls: "project-log-assignment-empty",
      text: "No time blocks found.",
    });
    return;
  }

  state.assignment.entries.forEach((entry, index) => {
    renderEntry(listEl, state, entry, index, callbacks);
  });
}

function renderEntry(
  containerEl: HTMLElement,
  state: AssignmentViewState,
  entry: EditableAssignmentEntry,
  entryIndex: number,
  callbacks: AssignmentViewRendererCallbacks,
): void {
  const itemEl = containerEl.createEl("section", {
    cls: "project-log-assignment-entry",
  });

  const titleEl = itemEl.createEl("div", {
    cls: "project-log-assignment-entry-title",
  });
  titleEl.createEl("strong", { text: entry.time });
  if (entry.isLegacy) {
    titleEl.createEl("span", {
      cls: "project-log-assignment-badge",
      text: "legacy",
    });
  }
  if (entry.dirty) {
    titleEl.createEl("span", {
      cls: "project-log-assignment-badge project-log-assignment-badge-dirty",
      text: "edited",
    });
  }

  itemEl.createEl("p", {
    cls: "project-log-assignment-preview",
    text: entry.bodyPreview || "No content",
  });

  renderProjectChips(itemEl, entry, entryIndex, callbacks);
  renderProjectPicker(itemEl, state, entry, entryIndex, callbacks);
  renderManualProjectInput(itemEl, entryIndex, callbacks);
}

function renderProjectChips(
  containerEl: HTMLElement,
  entry: DailyAssignmentEntry,
  entryIndex: number,
  callbacks: AssignmentViewRendererCallbacks,
): void {
  const chipsEl = containerEl.createEl("div", {
    cls: "project-log-assignment-chips",
  });

  if (entry.projects.length === 0) {
    chipsEl.createEl("span", {
      cls: "project-log-assignment-chip project-log-assignment-chip-empty",
      text: "No project",
    });
    return;
  }

  for (const project of entry.projects) {
    const chipEl = chipsEl.createEl("button", {
      cls: "project-log-assignment-chip",
      text: project,
    });
    chipEl.type = "button";
    chipEl.setAttribute("aria-label", `Remove ${project}`);
    chipEl.addEventListener("click", () => {
      callbacks.onRemoveEntryProject(entryIndex, project);
    });
  }
}

function renderProjectPicker(
  containerEl: HTMLElement,
  state: AssignmentViewState,
  entry: DailyAssignmentEntry,
  entryIndex: number,
  callbacks: AssignmentViewRendererCallbacks,
): void {
  if (!state.assignment) {
    return;
  }

  const pickerEl = containerEl.createEl("div", {
    cls: "project-log-assignment-picker",
  });
  const dropdown = new DropdownComponent(pickerEl);
  dropdown.addOption("", "Add project...");
  for (const project of state.assignment.projectOptions) {
    if (!entry.projects.includes(project)) {
      dropdown.addOption(project, project);
    }
  }
  dropdown.onChange((project) => {
    if (project.length === 0) {
      return;
    }
    callbacks.onUpdateEntryProjects(entryIndex, [...entry.projects, project]);
  });
}

function renderManualProjectInput(
  containerEl: HTMLElement,
  entryIndex: number,
  callbacks: AssignmentViewRendererCallbacks,
): void {
  const inputRowEl = containerEl.createEl("div", {
    cls: "project-log-assignment-new-project",
  });
  const input = new TextComponent(inputRowEl);
  input.setPlaceholder("New project");
  new ButtonComponent(inputRowEl)
    .setButtonText("Add")
    .setIcon("plus")
    .onClick(() => {
      const project = input.getValue().trim();
      if (project.length === 0) {
        return;
      }

      callbacks.onAddManualProject(entryIndex, project);
    });
}

function renderActions(
  containerEl: HTMLElement,
  renderPlan: AssignmentRenderPlan,
  callbacks: AssignmentViewRendererCallbacks,
): void {
  const actionsEl = containerEl.createEl("div", {
    cls: "project-log-assignment-actions",
  });

  new ButtonComponent(actionsEl)
    .setButtonText("Reload")
    .setIcon("refresh-cw")
    .onClick(() => {
      callbacks.onReload();
    });

  new ButtonComponent(actionsEl)
    .setButtonText("Open daily note")
    .setIcon("file-text")
    .onClick(() => {
      callbacks.onOpenDailyNote();
    });

  new ButtonComponent(actionsEl)
    .setButtonText("Apply")
    .setIcon("check")
    .setCta()
    .setDisabled(!renderPlan.canApply)
    .onClick(() => {
      callbacks.onApply();
    });
}
