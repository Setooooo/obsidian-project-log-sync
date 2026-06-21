import type { RequestUrlParam, RequestUrlResponse } from "obsidian";
import type { AiFileRenamerSettings } from "./settings-data";

export type RequestUrlLike = (request: RequestUrlParam) => Promise<Pick<RequestUrlResponse, "status"> & {
  json?: unknown;
  text?: string;
}>;

export interface RenamePromptInput {
  path: string;
  currentBasename: string;
  content: string;
  truncated: boolean;
}

export interface RequestFilenameSuggestionInput {
  requestUrl: RequestUrlLike;
  settings: AiFileRenamerSettings;
  file: {
    path: string;
    basename: string;
  };
  content: string;
  truncated: boolean;
}

export function buildRenamePrompt(input: RenamePromptInput): string {
  const truncationNotice = input.truncated
    ? "The note content was truncated because it exceeded the configured maximum. Use the visible content only."
    : "The full note content is included.";

  return [
    "Suggest a concise Obsidian Markdown note filename.",
    "Return only JSON that matches the provided schema.",
    "Rules:",
    "- Use the same language as the note content.",
    "- The filename must be 4-40 characters.",
    "- Return a basename only: no folder, no extension, no path separators.",
    "- Avoid Windows-invalid filename characters.",
    `Current path: ${input.path}`,
    `Current basename: ${input.currentBasename}`,
    `Content note: ${truncationNotice}`,
    "Note content:",
    input.content,
  ].join("\n");
}

export function parseResponsesFilename(responseJson: unknown): string {
  const rawText = extractResponsesText(responseJson);
  if (rawText === null) {
    throw new Error("AI response did not include a filename.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error("AI response was not valid JSON.");
  }

  if (
    typeof parsed === "object" &&
    parsed !== null &&
    "filename" in parsed &&
    typeof parsed.filename === "string"
  ) {
    return parsed.filename;
  }

  throw new Error("AI response did not include a filename.");
}

export async function requestFilenameSuggestion(
  input: RequestFilenameSuggestionInput,
): Promise<string> {
  const prompt = buildRenamePrompt({
    path: input.file.path,
    currentBasename: input.file.basename,
    content: input.content,
    truncated: input.truncated,
  });
  const response = await input.requestUrl({
    url: `${input.settings.baseUrl.replace(/\/+$/g, "")}/responses`,
    method: "POST",
    contentType: "application/json",
    throw: false,
    headers: {
      Authorization: `Bearer ${input.settings.apiKey}`,
    },
    body: JSON.stringify({
      model: input.settings.model,
      input: prompt,
      text: {
        format: {
          type: "json_schema",
          name: "filename_suggestion",
          schema: {
            type: "object",
            additionalProperties: false,
            properties: {
              filename: {
                type: "string",
                minLength: 4,
                maxLength: 40,
              },
            },
            required: ["filename"],
          },
          strict: true,
        },
      },
    }),
  });

  if (response.status >= 400) {
    throw new Error(`AI request failed with status ${response.status}: ${response.text ?? ""}`);
  }

  return parseResponsesFilename(response.json);
}

function extractResponsesText(responseJson: unknown): string | null {
  if (
    typeof responseJson === "object" &&
    responseJson !== null &&
    "output_text" in responseJson &&
    typeof responseJson.output_text === "string"
  ) {
    return responseJson.output_text;
  }

  if (
    typeof responseJson === "object" &&
    responseJson !== null &&
    "output" in responseJson &&
    Array.isArray(responseJson.output)
  ) {
    for (const outputItem of responseJson.output) {
      if (
        typeof outputItem === "object" &&
        outputItem !== null &&
        "content" in outputItem &&
        Array.isArray(outputItem.content)
      ) {
        for (const contentItem of outputItem.content) {
          if (
            typeof contentItem === "object" &&
            contentItem !== null &&
            "text" in contentItem &&
            typeof contentItem.text === "string"
          ) {
            return contentItem.text;
          }
        }
      }
    }
  }

  return null;
}
