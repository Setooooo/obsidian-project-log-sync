const WINDOWS_INVALID_FILENAME_CHARS = /[\\/:*?"<>|]/;
const WINDOWS_INVALID_FILENAME_CHARS_GLOBAL = /[\\/:*?"<>|]/g;
const MARKDOWN_EXTENSION = /\.md$/i;

export type FilenameValidationResult =
  | {
      ok: true;
    }
  | {
      ok: false;
      message: string;
    };

export function sanitizeFilenameSuggestion(value: string): string {
  return value
    .trim()
    .replace(/^["'`]+|["'`]+$/g, "")
    .replace(MARKDOWN_EXTENSION, "")
    .replace(WINDOWS_INVALID_FILENAME_CHARS_GLOBAL, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function validateFilenameSuggestion(value: string): FilenameValidationResult {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return {
      ok: false,
      message: "Filename cannot be empty.",
    };
  }
  if (trimmed.length < 4) {
    return {
      ok: false,
      message: "Filename must be at least 4 characters.",
    };
  }
  if (trimmed.length > 40) {
    return {
      ok: false,
      message: "Filename must be 40 characters or fewer.",
    };
  }
  if (/[\\/]/.test(trimmed)) {
    return {
      ok: false,
      message: "Filename cannot contain path separators.",
    };
  }
  if (WINDOWS_INVALID_FILENAME_CHARS.test(trimmed)) {
    return {
      ok: false,
      message: 'Filename cannot contain these characters: \\ / : * ? " < > |',
    };
  }
  return {
    ok: true,
  };
}

export function buildCandidatePath(input: {
  originalPath: string;
  candidateBasename: string;
  extension: string;
}): string {
  const parentPath = input.originalPath.split("/").slice(0, -1).join("/");
  const extension = input.extension.length > 0 ? input.extension : "md";
  return normalizeVaultPath(
    [parentPath, `${input.candidateBasename}.${extension}`].filter(Boolean).join("/"),
  );
}

function normalizeVaultPath(path: string): string {
  return path.replaceAll("\\", "/").replace(/^\/+/, "").replace(/\/+/g, "/");
}
