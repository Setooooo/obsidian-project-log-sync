import assert from "node:assert/strict";
import test from "node:test";

import {
  buildRenamePrompt,
  parseResponsesFilename,
  requestFilenameSuggestion,
} from "../../plugins/ai-file-renamer/src/ai-client.ts";

test("builds a rename prompt with file context, constraints, and truncation notice", () => {
  const prompt = buildRenamePrompt({
    path: "Project/Obsidian/Untitled.md",
    currentBasename: "Untitled",
    content: "# 命名插件\n\n通过大模型建议文件名。",
    truncated: true,
  });

  assert.match(prompt, /Project\/Obsidian\/Untitled\.md/);
  assert.match(prompt, /Untitled/);
  assert.match(prompt, /4-40 characters/);
  assert.match(prompt, /same language/);
  assert.match(prompt, /truncated/);
  assert.match(prompt, /通过大模型建议文件名/);
});

test("parses Responses API output_text JSON filename", () => {
  assert.equal(parseResponsesFilename({ output_text: '{"filename":"AI 文件重命名"}' }), "AI 文件重命名");
});

test("parses Responses API message output content text", () => {
  assert.equal(
    parseResponsesFilename({
      output: [
        {
          type: "message",
          content: [{ type: "output_text", text: '{"filename":"Project Notes"}' }],
        },
      ],
    }),
    "Project Notes",
  );
});

test("throws when Responses API output does not include a filename", () => {
  assert.throws(
    () => parseResponsesFilename({ output_text: '{"title":"Missing"}' }),
    /AI response did not include a filename/,
  );
});

test("requests filename suggestion through Responses API", async () => {
  const requests: unknown[] = [];
  const filename = await requestFilenameSuggestion({
    requestUrl: async (request) => {
      requests.push(request);
      return {
        status: 200,
        json: { output_text: '{"filename":"AI File Renamer"}' },
      };
    },
    settings: {
      baseUrl: "https://example.test/v1",
      apiKey: "secret",
      model: "test-model",
      maxContentCharacters: 12000,
    },
    file: {
      path: "Project/Obsidian/Untitled.md",
      basename: "Untitled",
    },
    content: "Plugin notes",
    truncated: false,
  });

  assert.equal(filename, "AI File Renamer");
  assert.deepEqual(requests, [
    {
      url: "https://example.test/v1/responses",
      method: "POST",
      contentType: "application/json",
      throw: false,
      headers: {
        Authorization: "Bearer secret",
      },
      body: JSON.stringify({
        model: "test-model",
        input: buildRenamePrompt({
          path: "Project/Obsidian/Untitled.md",
          currentBasename: "Untitled",
          content: "Plugin notes",
          truncated: false,
        }),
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
    },
  ]);
});

test("throws a readable error for HTTP failures", async () => {
  await assert.rejects(
    requestFilenameSuggestion({
      requestUrl: async () => ({
        status: 500,
        text: "server exploded",
      }),
      settings: {
        baseUrl: "https://example.test/v1",
        apiKey: "secret",
        model: "test-model",
        maxContentCharacters: 12000,
      },
      file: {
        path: "Project/Obsidian/Untitled.md",
        basename: "Untitled",
      },
      content: "Plugin notes",
      truncated: false,
    }),
    /AI request failed with status 500: server exploded/,
  );
});
