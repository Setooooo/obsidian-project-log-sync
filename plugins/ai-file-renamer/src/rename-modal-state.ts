import { buildCandidatePath, validateFilenameSuggestion } from "./filename";
import type { RenameTargetFile } from "./rename-flow";

export interface RenameModalValidationInput {
  file: RenameTargetFile;
  candidate: string;
  pathExists?: (path: string) => boolean;
}

export interface RenameModalValidation {
  canApply: boolean;
  message: string;
}

export function getRenameModalValidation(
  input: RenameModalValidationInput,
): RenameModalValidation {
  const validation = validateFilenameSuggestion(input.candidate);
  if (!validation.ok) {
    return {
      canApply: false,
      message: validation.message,
    };
  }

  const candidatePath = buildCandidatePath({
    originalPath: input.file.path,
    candidateBasename: input.candidate,
    extension: input.file.extension,
  });
  const conflicts = candidatePath !== input.file.path && input.pathExists?.(candidatePath) === true;
  if (conflicts) {
    return {
      canApply: false,
      message: `A file already exists at ${candidatePath}.`,
    };
  }

  return {
    canApply: true,
    message: "",
  };
}

