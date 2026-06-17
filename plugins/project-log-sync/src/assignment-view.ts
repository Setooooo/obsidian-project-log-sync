import {
  ItemView,
  Notice,
  type WorkspaceLeaf,
} from "obsidian";
import type ProjectLogSyncPlugin from "./main";
import {
  applyAssignmentCommit,
  previewAssignmentCommit,
} from "./assignment-commit";
import { PROJECT_LOG_ASSIGNMENT_VIEW_TYPE } from "./assignment-constants";
import {
  getDailyFiles,
  loadAssignmentState,
  resolveInitialDailyFile,
} from "./assignment-service";
import { getAssignmentRenderPlan } from "./assignment-render";
import { renderAssignmentView } from "./assignment-view-renderer";
import {
  assignmentViewReducer,
  createAssignmentViewState,
  type AssignmentViewAction,
  type AssignmentViewFile,
  type AssignmentViewState,
} from "./assignment-view-state";
import { confirmProjectLogSyncPreview } from "./preview-modal";

export class ProjectLogAssignmentView extends ItemView {
  private viewState: AssignmentViewState = createAssignmentViewState();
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
    });

    this.dispatch({ type: "set-selected-file", file });
    await this.loadSelectedFile();
  }

  private async loadSelectedFile(): Promise<void> {
    const selectedFile = this.viewState.selectedFile;
    if (!selectedFile) {
      this.dispatch({ type: "set-no-daily-notes" });
      this.render();
      return;
    }

    const assignment = await loadAssignmentState({
      app: this.plugin.app,
      file: selectedFile,
      settings: this.plugin.settings,
      manualProjects: this.viewState.manualProjects,
    });
    this.dispatch({ type: "set-assignment-state", assignment });
    this.render();
  }

  private async reload(): Promise<void> {
    await this.loadSelectedFile();
    new Notice("Project Log Assignment: reloaded.");
  }

  private render(): void {
    const renderPlan = getAssignmentRenderPlan(this.viewState.assignment, {
      isApplying: this.viewState.isApplying,
    });

    renderAssignmentView({
      containerEl: this.contentEl,
      state: this.viewState,
      dailyFiles: getDailyFiles(this.plugin.app, this.plugin.settings),
      renderPlan,
      callbacks: {
        onSelectFile: (file) => {
          this.dispatch({ type: "set-selected-file", file });
          void this.loadSelectedFile();
        },
        onReload: () => {
          void this.reload();
        },
        onOpenDailyNote: () => {
          void this.openDailyNote();
        },
        onApply: () => {
          void this.applyChanges();
        },
        onUpdateEntryProjects: (entryIndex, projects) => {
          this.dispatch({
            type: "update-entry-projects",
            entryIndex,
            projects,
          });
          this.render();
        },
        onRemoveEntryProject: (entryIndex, project) => {
          this.dispatch({
            type: "remove-entry-project",
            entryIndex,
            project,
          });
          this.render();
        },
        onAddManualProject: (entryIndex, project) => {
          this.addManualProject(entryIndex, project);
        },
      },
    });
  }

  private dispatch(action: AssignmentViewAction): void {
    this.viewState = assignmentViewReducer(this.viewState, action);
  }

  private addManualProject(entryIndex: number, project: string): void {
    try {
      this.dispatch({
        type: "add-manual-project",
        entryIndex,
        project,
      });
      this.render();
    } catch (error) {
      new Notice(error instanceof Error ? error.message : String(error));
    }
  }

  private async openDailyNote(): Promise<void> {
    if (!this.viewState.selectedFile) {
      return;
    }
    await this.plugin.app.workspace.openLinkText(this.viewState.selectedFile.path, "", false);
  }

  private async applyChanges(): Promise<void> {
    const { assignment, selectedFile, isApplying } = this.viewState;
    if (!assignment || !selectedFile || isApplying) {
      return;
    }

    this.dispatch({ type: "begin-apply" });
    this.render();

    try {
      const preview = await previewAssignmentCommit({
        app: this.plugin.app,
        file: selectedFile,
        originalContent: assignment.originalContent,
        entries: assignment.entries,
        settings: this.plugin.settings,
      });
      const confirmed = await confirmProjectLogSyncPreview(this.plugin.app, preview);
      if (!confirmed) {
        this.dispatch({ type: "finish-apply-success" });
        this.render();
        return;
      }

      const report = await applyAssignmentCommit({
        app: this.plugin.app,
        file: selectedFile,
        originalContent: assignment.originalContent,
        entries: assignment.entries,
        settings: this.plugin.settings,
      });
      if (report.errors.length > 0) {
        throw new Error(report.errors[0]?.message ?? "Project log sync failed.");
      }
      this.dispatch({ type: "finish-apply-success" });
      await this.loadSelectedFile();
      new Notice(
        `Project Log Assignment: applied and synced. Created ${report.created.length}, updated ${report.updated.length}, unchanged ${report.unchanged.length}.`,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.dispatch({ type: "finish-apply-error", message });
      this.render();
      new Notice(`Project Log Assignment: ${message}`);
    }
  }
}
