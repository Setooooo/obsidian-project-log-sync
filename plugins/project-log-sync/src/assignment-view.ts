import {
  ButtonComponent,
  DropdownComponent,
  ItemView,
  Notice,
  TextComponent,
  type TFile,
  type WorkspaceLeaf,
} from "obsidian";
import type ProjectLogSyncPlugin from "./main";
import { PROJECT_LOG_ASSIGNMENT_VIEW_TYPE } from "./assignment-constants";
import type { DailyAssignmentEntry } from "./assignment";
import {
  applyAssignmentStateAndSync,
  getDailyFiles,
  loadAssignmentState,
  resolveInitialDailyFile,
  type AssignmentState,
} from "./assignment-service";
import { getAssignmentRenderPlan } from "./assignment-render";
import { normalizeProjectName } from "./daily-note-rules";

type EditableAssignmentEntry = DailyAssignmentEntry & {
  dirty?: boolean;
};

export class ProjectLogAssignmentView extends ItemView {
  private state: AssignmentState | null = null;
  private selectedFile: TFile | null = null;
  private isApplying = false;
  private manualProjects = new Set<string>();
  private readonly plugin: ProjectLogSyncPlugin;

  constructor(leaf: WorkspaceLeaf, plugin: ProjectLogSyncPlugin) {
    super(leaf);
    this.plugin = plugin;
  }

  override getViewType(): string {
    return PROJECT_LOG_ASSIGNMENT_VIEW_TYPE;
  }

  override getDisplayText(): string {
    return "Project log assignment";
  }

  override getIcon(): string {
    return "list-checks";
  }

  override async onOpen(): Promise<void> {
    this.addAction("refresh-cw", "Reload", () => {
      void this.reload();
    });
    await this.loadInitialFile();
  }

  async loadInitialFile(): Promise<void> {
    const file = resolveInitialDailyFile({
      app: this.plugin.app,
      activeFile: this.plugin.app.workspace.getActiveFile(),
      settings: this.plugin.settings,
    }) as TFile | null;

    this.selectedFile = file;
    await this.loadSelectedFile();
  }

  private async loadSelectedFile(): Promise<void> {
    if (!this.selectedFile) {
      this.state = {
        selectedDate: null,
        filePath: null,
        originalContent: "",
        entries: [],
        projectOptions: [],
        errors: ["No daily notes found."],
        isDirty: false,
      };
      this.render();
      return;
    }

    this.state = await loadAssignmentState({
      app: this.plugin.app,
      file: this.selectedFile,
      settings: this.plugin.settings,
      manualProjects: [...this.manualProjects],
    });
    this.render();
  }

  private async reload(): Promise<void> {
    await this.loadSelectedFile();
    new Notice("Project Log Assignment: reloaded.");
  }

  private render(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("project-log-assignment-view");

    this.renderHeader(contentEl);
    this.renderErrors(contentEl);

    const renderPlan = getAssignmentRenderPlan(this.state, {
      isApplying: this.isApplying,
    });
    if (renderPlan.showEntries) {
      this.renderEntries(contentEl);
    }
    if (renderPlan.showActions) {
      this.renderActions(contentEl);
    }
  }

  private renderHeader(containerEl: HTMLElement): void {
    const headerEl = containerEl.createEl("div", {
      cls: "project-log-assignment-header",
    });
    headerEl.createEl("h2", { text: "项目日志归属" });

    const dailyFiles = getDailyFiles(this.plugin.app, this.plugin.settings);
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

    if (this.selectedFile) {
      dropdown.setValue(this.selectedFile.path);
    }

    dropdown.onChange((path) => {
      const nextFile = dailyFiles.find((file) => file.path === path) as TFile | undefined;
      if (!nextFile) {
        return;
      }
      this.selectedFile = nextFile;
      void this.loadSelectedFile();
    });

    const metaEl = headerEl.createEl("div", {
      cls: "project-log-assignment-meta",
      text: this.state?.filePath ?? "No daily note selected",
    });
    if (this.state?.isDirty) {
      metaEl.createEl("span", {
        cls: "project-log-assignment-dirty",
        text: " Unsaved changes",
      });
    }
  }

  private renderErrors(containerEl: HTMLElement): void {
    if (!this.state || this.state.errors.length === 0) {
      return;
    }

    const errorsEl = containerEl.createEl("div", {
      cls: "project-log-assignment-errors",
    });
    for (const error of this.state.errors) {
      errorsEl.createEl("div", { text: error });
    }
  }

  private renderEntries(containerEl: HTMLElement): void {
    const listEl = containerEl.createEl("div", {
      cls: "project-log-assignment-list",
    });

    if (!this.state || this.state.entries.length === 0) {
      listEl.createEl("p", {
        cls: "project-log-assignment-empty",
        text: "No time blocks found.",
      });
      return;
    }

    this.state.entries.forEach((entry, index) => {
      this.renderEntry(listEl, entry as EditableAssignmentEntry, index);
    });
  }

  private renderEntry(
    containerEl: HTMLElement,
    entry: EditableAssignmentEntry,
    entryIndex: number,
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

    this.renderProjectChips(itemEl, entry);
    this.renderProjectPicker(itemEl, entryIndex);
    this.renderManualProjectInput(itemEl, entryIndex);
  }

  private renderProjectChips(containerEl: HTMLElement, entry: DailyAssignmentEntry): void {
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
        this.updateEntryProjects(entry, entry.projects.filter((value) => value !== project));
      });
    }
  }

  private renderProjectPicker(containerEl: HTMLElement, entryIndex: number): void {
    if (!this.state) {
      return;
    }

    const entry = this.state.entries[entryIndex] as EditableAssignmentEntry;
    const pickerEl = containerEl.createEl("div", {
      cls: "project-log-assignment-picker",
    });
    const dropdown = new DropdownComponent(pickerEl);
    dropdown.addOption("", "Add project...");
    for (const project of this.state.projectOptions) {
      if (!entry.projects.includes(project)) {
        dropdown.addOption(project, project);
      }
    }
    dropdown.onChange((project) => {
      if (project.length === 0) {
        return;
      }
      this.updateEntryProjects(entry, [...entry.projects, project]);
    });
  }

  private renderManualProjectInput(containerEl: HTMLElement, entryIndex: number): void {
    if (!this.state) {
      return;
    }

    const entry = this.state.entries[entryIndex] as EditableAssignmentEntry;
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

        try {
          const normalizedProject = normalizeProjectName(project);
          this.manualProjects.add(normalizedProject);
          this.updateEntryProjects(entry, [...entry.projects, normalizedProject]);
        } catch (error) {
          new Notice(error instanceof Error ? error.message : String(error));
        }
      });
  }

  private renderActions(containerEl: HTMLElement): void {
    const actionsEl = containerEl.createEl("div", {
      cls: "project-log-assignment-actions",
    });

    new ButtonComponent(actionsEl)
      .setButtonText("Reload")
      .setIcon("refresh-cw")
      .onClick(() => {
        void this.reload();
      });

    new ButtonComponent(actionsEl)
      .setButtonText("Open daily note")
      .setIcon("file-text")
      .onClick(() => {
        void this.openDailyNote();
      });

    new ButtonComponent(actionsEl)
      .setButtonText("Apply")
      .setIcon("check")
      .setCta()
      .setDisabled(
        !getAssignmentRenderPlan(this.state, { isApplying: this.isApplying }).canApply,
      )
      .onClick(() => {
        void this.applyChanges();
      });
  }

  private updateEntryProjects(entry: EditableAssignmentEntry, projects: string[]): void {
    entry.projects = [
      ...new Set(
        projects
          .map((project) => normalizeProjectName(project))
          .filter((project) => project.length > 0),
      ),
    ];
    entry.dirty = true;
    if (this.state) {
      this.state.isDirty = true;
      this.state.projectOptions = [...new Set([...this.state.projectOptions, ...entry.projects])].sort(
        (a, b) => a.localeCompare(b),
      );
    }
    this.render();
  }

  private async openDailyNote(): Promise<void> {
    if (!this.selectedFile) {
      return;
    }
    await this.plugin.app.workspace.openLinkText(this.selectedFile.path, "", false);
  }

  private async applyChanges(): Promise<void> {
    if (!this.state || !this.selectedFile || this.isApplying) {
      return;
    }

    this.isApplying = true;
    this.render();

    try {
      const report = await applyAssignmentStateAndSync({
        app: this.plugin.app,
        file: this.selectedFile,
        originalContent: this.state.originalContent,
        entries: this.state.entries,
        settings: this.plugin.settings,
      });
      if (report.errors.length > 0) {
        throw new Error(report.errors[0]?.message ?? "Project log sync failed.");
      }
      this.isApplying = false;
      await this.loadSelectedFile();
      new Notice(
        `Project Log Assignment: applied and synced. Created ${report.created.length}, updated ${report.updated.length}, unchanged ${report.unchanged.length}.`,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.state.errors = [message];
      this.render();
      new Notice(`Project Log Assignment: ${message}`);
    } finally {
      if (this.isApplying) {
        this.isApplying = false;
        this.render();
      }
    }
  }
}
