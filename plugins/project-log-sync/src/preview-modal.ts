import { ButtonComponent, Modal, type App } from "obsidian";
import {
  canConfirmProjectLogSyncPreview,
  getProjectLogSyncPreviewSummary,
  type ProjectLogSyncPreview,
} from "./preview";

export async function confirmProjectLogSyncPreview(
  app: App,
  preview: ProjectLogSyncPreview,
): Promise<boolean> {
  return new Promise((resolve) => {
    let didResolve = false;
    const resolveOnce = (confirmed: boolean): void => {
      if (didResolve) {
        return;
      }
      didResolve = true;
      resolve(confirmed);
    };

    class ProjectLogSyncPreviewModal extends Modal {
      private confirmed = false;

      override onOpen(): void {
        this.titleEl.setText("Project Log Sync Preview");
        this.contentEl.empty();
        this.contentEl.addClass("project-log-sync-preview");

        renderPreviewContent(this.contentEl, preview);

        const actionsEl = this.contentEl.createEl("div", {
          cls: "project-log-sync-preview-actions",
        });

        new ButtonComponent(actionsEl)
          .setButtonText("Cancel")
          .setIcon("x")
          .onClick(() => {
            this.close();
          });

        new ButtonComponent(actionsEl)
          .setButtonText("Apply")
          .setIcon("check")
          .setCta()
          .setDisabled(!canConfirmProjectLogSyncPreview(preview))
          .onClick(() => {
            if (!canConfirmProjectLogSyncPreview(preview)) {
              return;
            }

            this.confirmed = true;
            this.close();
          });
      }

      override onClose(): void {
        this.contentEl.empty();
        resolveOnce(this.confirmed);
      }
    }

    new ProjectLogSyncPreviewModal(app).open();
  });
}

function renderPreviewContent(
  containerEl: HTMLElement,
  preview: ProjectLogSyncPreview,
): void {
  const summary = getProjectLogSyncPreviewSummary(preview);
  const summaryEl = containerEl.createEl("div", {
    cls: "project-log-sync-preview-summary",
  });

  renderSummaryItem(summaryEl, "Daily note", summary.dailyNoteUpdates);
  renderSummaryItem(summaryEl, "Create", summary.created);
  renderSummaryItem(summaryEl, "Update", summary.updated);
  renderSummaryItem(summaryEl, "Unchanged", summary.unchanged);
  renderSummaryItem(summaryEl, "Skipped", summary.skipped);
  renderSummaryItem(summaryEl, "Warnings", summary.warnings);
  renderSummaryItem(summaryEl, "Errors", summary.errors);

  if (!canConfirmProjectLogSyncPreview(preview)) {
    containerEl.createEl("p", {
      cls: "project-log-sync-preview-note",
      text:
        summary.errors > 0
          ? "Resolve errors before applying."
          : "There are no file changes to apply.",
    });
  }

  if (preview.dailyNoteChange) {
    renderPathSection(containerEl, "Daily note update", [preview.dailyNoteChange.path]);
  }
  renderPathSection(containerEl, "Project logs to create", preview.report.created);
  renderPathSection(containerEl, "Project logs to update", preview.report.updated);
  renderPathSection(containerEl, "Unchanged project logs", preview.report.unchanged);
  renderMessageSection(containerEl, "Skipped", preview.report.skipped);
  renderMessageSection(containerEl, "Warnings", preview.report.warnings);
  renderMessageSection(containerEl, "Errors", preview.report.errors);
}

function renderSummaryItem(
  containerEl: HTMLElement,
  label: string,
  count: number,
): void {
  const itemEl = containerEl.createEl("div", {
    cls: "project-log-sync-preview-summary-item",
  });
  itemEl.createEl("span", { text: label });
  itemEl.createEl("strong", { text: String(count) });
}

function renderPathSection(
  containerEl: HTMLElement,
  title: string,
  paths: string[],
): void {
  if (paths.length === 0) {
    return;
  }

  renderSection(containerEl, title, paths);
}

function renderMessageSection(
  containerEl: HTMLElement,
  title: string,
  messages: { path: string; message: string }[],
): void {
  if (messages.length === 0) {
    return;
  }

  renderSection(
    containerEl,
    title,
    messages.map(({ path, message }) => (path.length > 0 ? `${path}: ${message}` : message)),
  );
}

function renderSection(
  containerEl: HTMLElement,
  title: string,
  items: string[],
): void {
  const sectionEl = containerEl.createEl("section", {
    cls: "project-log-sync-preview-section",
  });
  sectionEl.createEl("h3", { text: title });

  const listEl = sectionEl.createEl("ul");
  for (const item of items) {
    listEl.createEl("li", { text: item });
  }
}
