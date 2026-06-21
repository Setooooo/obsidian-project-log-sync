import { App, ButtonComponent, Modal, Setting } from "obsidian";
import { getRenameModalValidation } from "./rename-modal-state";
import type { RenameConfirmation, RenameTargetFile } from "./rename-flow";

export interface ConfirmAiRenameInput {
  file: RenameTargetFile;
  suggestedBasename: string;
  truncated: boolean;
  pathExists?(path: string): boolean;
}

export function confirmAiFileRename(
  app: App,
  input: ConfirmAiRenameInput,
): Promise<RenameConfirmation> {
  return new Promise((resolve) => {
    const modal = new AiFileRenameModal(app, input, resolve);
    modal.open();
  });
}

class AiFileRenameModal extends Modal {
  private resolved = false;

  constructor(
    app: App,
    private readonly input: ConfirmAiRenameInput,
    private readonly resolve: (result: RenameConfirmation) => void,
  ) {
    super(app);
  }

  onOpen(): void {
    this.modalEl.addClass("ai-file-renamer-modal");
    this.setTitle("AI file rename suggestion");

    this.contentEl.createEl("div", {
      cls: "ai-file-renamer-path",
      text: this.input.file.path,
    });

    if (this.input.truncated) {
      this.contentEl.createEl("div", {
        cls: "ai-file-renamer-warning",
        text: "The note was truncated before sending to the model.",
      });
    }

    let candidate = this.input.suggestedBasename;
    let applyButton: ButtonComponent;
    const errorEl = this.contentEl.createEl("div", {
      cls: "ai-file-renamer-error",
    });

    const refreshValidation = () => {
      const validation = getRenameModalValidation({
        file: this.input.file,
        candidate,
        pathExists: this.input.pathExists,
      });
      errorEl.setText(validation.message);
      applyButton.setDisabled(!validation.canApply);
    };

    new Setting(this.contentEl)
      .setName("New filename")
      .setDesc("Basename only. The .md extension is preserved.")
      .addText((text) =>
        text
          .setValue(candidate)
          .onChange((value) => {
            candidate = value;
            refreshValidation();
          }),
      );

    const actionsEl = this.contentEl.createDiv({ cls: "ai-file-renamer-actions" });
    new ButtonComponent(actionsEl)
      .setButtonText("Ignore")
      .onClick(() => {
        this.finish({ action: "ignore" });
      });
    applyButton = new ButtonComponent(actionsEl)
      .setButtonText("Apply")
      .setCta()
      .onClick(() => {
        this.finish({ action: "apply", basename: candidate });
      });
    refreshValidation();
  }

  onClose(): void {
    this.contentEl.empty();
    if (!this.resolved) {
      this.resolve({ action: "ignore" });
      this.resolved = true;
    }
  }

  private finish(result: RenameConfirmation): void {
    this.resolved = true;
    this.resolve(result);
    this.close();
  }
}
