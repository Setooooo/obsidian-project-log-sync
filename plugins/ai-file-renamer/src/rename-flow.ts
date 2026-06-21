import type { AiFileRenamerSettings } from "./settings-data";
import { buildCandidatePath, sanitizeFilenameSuggestion, validateFilenameSuggestion } from "./filename";
import { prepareContentForModel } from "./content";

export interface RenameTargetFile {
  path: string;
  name: string;
  basename: string;
  extension: string;
}

export type RenameConfirmation =
  | {
      action: "apply";
      basename: string;
    }
  | {
      action: "ignore";
    };

export interface AiFileRenamerRuntime<TFile extends RenameTargetFile> {
  settings: AiFileRenamerSettings;
  getActiveFile(): TFile | null;
  readFile(file: TFile): Promise<string>;
  suggestFilename(input: {
    file: TFile;
    content: string;
    truncated: boolean;
  }): Promise<string>;
  confirmRename(input: {
    file: TFile;
    suggestedBasename: string;
    truncated: boolean;
  }): Promise<RenameConfirmation>;
  pathExists(path: string): boolean;
  renameFile(file: TFile, newPath: string): Promise<void>;
  notice(message: string): void;
}

export async function runAiFileRenameCommand<TFile extends RenameTargetFile>(
  runtime: AiFileRenamerRuntime<TFile>,
): Promise<void> {
  const activeFile = runtime.getActiveFile();
  if (activeFile === null) {
    runtime.notice("AI File Renamer: no active file.");
    return;
  }
  if (activeFile.extension.toLowerCase() !== "md") {
    runtime.notice("AI File Renamer: only Markdown files are supported.");
    return;
  }
  if (!hasRequiredSettings(runtime.settings)) {
    runtime.notice("AI File Renamer: configure Base URL, API key, and model first.");
    return;
  }

  const originalFile = activeFile;
  const rawContent = await runtime.readFile(originalFile);
  const preparedContent = prepareContentForModel(
    rawContent,
    runtime.settings.maxContentCharacters,
  );
  if (preparedContent.truncated) {
    runtime.notice("AI File Renamer: note content was truncated before sending.");
  }

  const rawSuggestion = await runtime.suggestFilename({
    file: originalFile,
    content: preparedContent.content,
    truncated: preparedContent.truncated,
  });
  const suggestedBasename = sanitizeFilenameSuggestion(rawSuggestion);
  const confirmation = await runtime.confirmRename({
    file: originalFile,
    suggestedBasename,
    truncated: preparedContent.truncated,
  });

  if (confirmation.action === "ignore") {
    return;
  }

  const candidateBasename = sanitizeFilenameSuggestion(confirmation.basename);
  const validation = validateFilenameSuggestion(candidateBasename);
  if (!validation.ok) {
    runtime.notice(`AI File Renamer: ${validation.message}`);
    return;
  }

  const newPath = buildCandidatePath({
    originalPath: originalFile.path,
    candidateBasename,
    extension: originalFile.extension,
  });
  if (newPath !== originalFile.path && runtime.pathExists(newPath)) {
    runtime.notice(`AI File Renamer: a file already exists at ${newPath}.`);
    return;
  }

  await runtime.renameFile(originalFile, newPath);
}

function hasRequiredSettings(settings: AiFileRenamerSettings): boolean {
  return (
    settings.baseUrl.trim().length > 0 &&
    settings.apiKey.trim().length > 0 &&
    settings.model.trim().length > 0
  );
}
