import type { AssignmentState } from "./assignment-service";

export interface AssignmentRenderPlan {
  showEntries: boolean;
  showActions: boolean;
  canApply: boolean;
}

export function getAssignmentRenderPlan(
  state: AssignmentState | null,
): AssignmentRenderPlan {
  return {
    showEntries: Boolean(state && state.errors.length === 0),
    showActions: Boolean(state),
    canApply: Boolean(state && state.errors.length === 0),
  };
}
