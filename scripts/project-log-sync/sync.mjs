import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseDailyNote } from "./parser.mjs";
import { buildProjectLogContent } from "./writer.mjs";

const DAILY_FOLDER = "Daliy";
const PROJECT_FOLDER = "Project";
const PROJECT_LOG_FOLDER = "01-日志";

export async function syncProjectLogs({ vaultRoot, date, dryRun = false }) {
  if (!vaultRoot) {
    throw new Error("vaultRoot is required");
  }
  if (!isDateString(date)) {
    throw new Error(`Invalid date: ${date}`);
  }

  const dailyRelativePath = path.posix.join(DAILY_FOLDER, `${date}.md`);
  const dailyPath = path.join(vaultRoot, DAILY_FOLDER, `${date}.md`);
  const report = {
    dryRun,
    date,
    created: [],
    updated: [],
    unchanged: [],
    skipped: [],
    warnings: [],
    errors: [],
  };

  let dailyContent;
  try {
    dailyContent = await readFile(dailyPath, "utf8");
  } catch (error) {
    report.errors.push({
      path: dailyRelativePath,
      message: `Daily note not found: ${dailyRelativePath}`,
    });
    return report;
  }

  let entries;
  try {
    entries = parseDailyNote({
      date,
      relativePath: dailyRelativePath,
      content: dailyContent,
      warnings: report.warnings,
    });
  } catch (error) {
    report.errors.push({
      path: dailyRelativePath,
      message: error.message,
    });
    return report;
  }

  const embedsByProject = groupEmbedsByProject(entries);
  if (embedsByProject.size === 0) {
    report.skipped.push({
      path: dailyRelativePath,
      message: "No tagged project log entries found",
    });
    return report;
  }

  for (const [project, embeds] of embedsByProject) {
    const relativePath = path.posix.join(
      PROJECT_FOLDER,
      project,
      PROJECT_LOG_FOLDER,
      `${date}.md`,
    );
    const targetPath = path.join(
      vaultRoot,
      PROJECT_FOLDER,
      project,
      PROJECT_LOG_FOLDER,
      `${date}.md`,
    );
    const existingContent = await readExistingFile(targetPath);
    const nextContent = buildProjectLogContent({
      date,
      embeds,
      existingContent,
    });

    if (existingContent === nextContent) {
      report.unchanged.push(relativePath);
      continue;
    }

    if (dryRun) {
      if (existingContent === "") {
        report.created.push(relativePath);
      } else {
        report.updated.push(relativePath);
      }
      continue;
    }

    await mkdir(path.dirname(targetPath), { recursive: true });
    await writeFile(targetPath, nextContent, "utf8");
    if (existingContent === "") {
      report.created.push(relativePath);
    } else {
      report.updated.push(relativePath);
    }
  }

  return report;
}

function groupEmbedsByProject(entries) {
  const projects = new Map();
  for (const entry of entries) {
    for (const project of entry.projects) {
      if (!projects.has(project)) {
        projects.set(project, []);
      }
      projects.get(project).push({
        time: entry.time,
        target: entry.embedTarget,
        alias: entry.alias,
      });
    }
  }
  return projects;
}

async function readExistingFile(filePath) {
  try {
    return await readFile(filePath, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") {
      return "";
    }
    throw error;
  }
}

function isDateString(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}
