export interface ProjectLogEmbed {
  time: string;
  target: string;
  alias: string;
}

export interface BuildProjectLogContentOptions {
  date: string;
  embeds: ProjectLogEmbed[];
  existingContent?: string;
}

const START_MARKER = "<!-- project-log-sync:start -->";
const END_MARKER = "<!-- project-log-sync:end -->";

export function buildProjectLogContent({
  date,
  embeds,
  existingContent = "",
}: BuildProjectLogContentOptions): string {
  const managedRegion = buildManagedRegion(embeds);
  const startIndex = existingContent.indexOf(START_MARKER);
  const endIndex = existingContent.indexOf(END_MARKER, startIndex + START_MARKER.length);

  if (startIndex !== -1 && endIndex !== -1) {
    return [
      existingContent.slice(0, startIndex),
      managedRegion,
      existingContent.slice(endIndex + END_MARKER.length),
    ].join("");
  }

  if (existingContent.length > 0) {
    return `${ensureTrailingBlankLine(existingContent)}${managedRegion}\n`;
  }

  return [`# ${date}`, "", managedRegion, ""].join("\n");
}

function renderEmbed(embed: ProjectLogEmbed): string {
  return `![[${embed.target}|${embed.alias}]]`;
}

function buildManagedRegion(embeds: ProjectLogEmbed[]): string {
  const lines: string[] = [];
  const seen = new Set<string>();

  for (const embed of [...embeds].sort((a, b) => a.time.localeCompare(b.time))) {
    const line = renderEmbed(embed);
    if (seen.has(line)) {
      continue;
    }

    seen.add(line);
    lines.push(line);
  }

  if (lines.length === 0) {
    return [START_MARKER, END_MARKER].join("\n");
  }

  return [START_MARKER, lines.join("\n\n"), END_MARKER].join("\n");
}

function ensureTrailingBlankLine(content: string): string {
  const withoutTrailingWhitespace = content.replace(/[ \t\r\n]+$/g, "");
  return `${withoutTrailingWhitespace}\n\n`;
}
