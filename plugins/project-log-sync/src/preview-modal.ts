import { ButtonComponent, Modal, type App } from "obsidian";
import {
  getProjectLogSyncPreviewProjection,
  type ProjectLogSyncPreview,
  type ProjectLogSyncPreviewProjection,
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

        const projection = getProjectLogSyncPreviewProjection(preview);
        renderPreviewContent(this.contentEl, projection);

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
          .setDisabled(!projection.canConfirm)
          .onClick(() => {
            if (!projection.canConfirm) {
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
  projection: ProjectLogSyncPreviewProjection,
): void {
  const summaryEl = containerEl.createEl("div", {
    cls: "project-log-sync-preview-summary",
  });

  renderSummaryItem(summaryEl, "Daily note", projection.summary.dailyNoteUpdates);
  renderSummaryItem(summaryEl, "Create", projection.summary.created);
  renderSummaryItem(summaryEl, "Update", projection.summary.updated);
  renderSummaryItem(summaryEl, "Unchanged", projection.summary.unchanged);
  renderSummaryItem(summaryEl, "Skipped", projection.summary.skipped);
  renderSummaryItem(summaryEl, "Warnings", projection.summary.warnings);
  renderSummaryItem(summaryEl, "Errors", projection.summary.errors);

  if (projection.disabledReason) {
    containerEl.createEl("p", {
      cls: "project-log-sync-preview-note",
      text: projection.disabledReason,
    });
  }

  for (const section of projection.sections) {
    renderSection(containerEl, section.title, section.items);
  }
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
