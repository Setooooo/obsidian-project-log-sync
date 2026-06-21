export interface PreparedContent {
  content: string;
  truncated: boolean;
}

export function prepareContentForModel(content: string, maxContentCharacters: number): PreparedContent {
  if (content.length <= maxContentCharacters) {
    return {
      content,
      truncated: false,
    };
  }
  return {
    content: content.slice(0, maxContentCharacters),
    truncated: true,
  };
}

