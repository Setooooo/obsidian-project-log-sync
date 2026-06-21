export interface AiFileRenamerSettings {
  baseUrl: string;
  apiKey: string;
  model: string;
  maxContentCharacters: number;
}

export const DEFAULT_SETTINGS: AiFileRenamerSettings = {
  baseUrl: "https://api.openai.com/v1",
  apiKey: "",
  model: "",
  maxContentCharacters: 12000,
};

export function normalizeSettings(
  settings: Partial<AiFileRenamerSettings> | null | undefined,
): AiFileRenamerSettings {
  const loadedSettings = settings ?? {};
  return {
    baseUrl: normalizeBaseUrl(loadedSettings.baseUrl ?? DEFAULT_SETTINGS.baseUrl),
    apiKey: loadedSettings.apiKey ?? DEFAULT_SETTINGS.apiKey,
    model: (loadedSettings.model ?? DEFAULT_SETTINGS.model).trim(),
    maxContentCharacters: normalizeMaxContentCharacters(loadedSettings.maxContentCharacters),
  };
}

export function normalizeBaseUrl(value: string): string {
  const trimmed = value.trim().replace(/\/+$/g, "");
  return trimmed.length > 0 ? trimmed : DEFAULT_SETTINGS.baseUrl;
}

export function normalizeMaxContentCharacters(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return DEFAULT_SETTINGS.maxContentCharacters;
  }
  return Math.max(1000, Math.min(100000, Math.trunc(value)));
}
