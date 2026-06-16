import type { Command, IconName, WorkspaceLeaf } from "obsidian";
import { PROJECT_LOG_ASSIGNMENT_VIEW_TYPE } from "./assignment-constants";

type AssignmentPanelHost = {
  addCommand(command: Command): unknown;
  addRibbonIcon(
    icon: IconName,
    title: string,
    callback: (evt: MouseEvent) => unknown,
  ): unknown;
  registerView(type: string, viewCreator: (leaf: WorkspaceLeaf) => unknown): void;
  app: {
    workspace: {
      ensureSideLeaf(
        type: string,
        side: "right",
        options: { active?: boolean; reveal?: boolean },
      ): Promise<unknown>;
    };
  };
};

export function registerProjectLogAssignmentPanel(
  host: AssignmentPanelHost,
  viewCreator: (leaf: WorkspaceLeaf) => unknown,
): void {
  host.registerView(PROJECT_LOG_ASSIGNMENT_VIEW_TYPE, viewCreator);
  host.addRibbonIcon("list-checks", "Open project log assignment panel", () => {
    void openProjectLogAssignmentPanel(host);
  });
  host.addCommand({
    id: "open-project-log-assignment-panel",
    name: "Open project log assignment panel",
    callback: async () => {
      await openProjectLogAssignmentPanel(host);
    },
  });
}

export async function openProjectLogAssignmentPanel(
  host: AssignmentPanelHost,
): Promise<void> {
  await host.app.workspace.ensureSideLeaf(PROJECT_LOG_ASSIGNMENT_VIEW_TYPE, "right", {
    active: true,
    reveal: true,
  });
}
