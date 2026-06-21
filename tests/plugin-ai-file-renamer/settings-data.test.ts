import assert from "node:assert/strict";
import test from "node:test";

import {
  DEFAULT_SETTINGS,
  normalizeSettings,
} from "../../plugins/ai-file-renamer/src/settings-data.ts";

test("normalizes missing settings on first plugin load", () => {
  assert.deepEqual(normalizeSettings(null), DEFAULT_SETTINGS);
});

test("normalizes base URL and max content character bounds", () => {
  assert.deepEqual(
    normalizeSettings({
      baseUrl: "https://example.test/v1///",
      apiKey: "secret",
      model: " model-name ",
      maxContentCharacters: 10,
    }),
    {
      baseUrl: "https://example.test/v1",
      apiKey: "secret",
      model: "model-name",
      maxContentCharacters: 1000,
    },
  );
});

