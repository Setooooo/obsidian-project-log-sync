#!/usr/bin/env node
import { syncProjectLogs, type ProjectLogCliReport } from "./project-log-sync/sync";
import { isDateString } from "../plugins/project-log-sync/src/vault-path";

const args = parseArgs(process.argv.slice(2));

try {
  const report = await syncProjectLogs({
    vaultRoot: args.vault,
    date: args.date,
    dryRun: args.dryRun,
  });
  printReport(report);
  process.exitCode = report.errors.length > 0 ? 1 : 0;
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}

interface CliArgs {
  vault: string;
  date: string;
  dryRun: boolean;
}

function parseArgs(argv: string[]): CliArgs {
  const parsed: CliArgs = {
    vault: process.cwd(),
    date: process.env.npm_config_date ?? localDateString(new Date()),
    dryRun: isTruthy(process.env.npm_config_dry_run),
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--dry-run") {
      parsed.dryRun = true;
      continue;
    }
    if (arg === "--vault") {
      parsed.vault = readValue(argv, index, arg);
      index += 1;
      continue;
    }
    if (arg === "--date") {
      parsed.date = readValue(argv, index, arg);
      index += 1;
      continue;
    }
    if (arg === "--help" || arg === "-h") {
      printHelp();
      process.exit(0);
    }
    if (isDateString(arg)) {
      parsed.date = arg;
      continue;
    }
    throw new Error(`Unknown argument: ${arg}`);
  }

  return parsed;
}

function readValue(argv: string[], index: number, arg: string): string {
  const value = argv[index + 1];
  if (!value || value.startsWith("--")) {
    throw new Error(`Missing value for ${arg}`);
  }
  return value;
}

function printReport(report: ProjectLogCliReport): void {
  const createLabel = report.dryRun ? "would create" : "created";
  const updateLabel = report.dryRun ? "would update" : "updated";
  console.log(`date: ${report.date}`);
  console.log(`dry-run: ${report.dryRun}`);
  console.log(`${createLabel}: ${report.created.length}`);
  console.log(`${updateLabel}: ${report.updated.length}`);
  console.log(`unchanged: ${report.unchanged.length}`);
  console.log(`skipped: ${report.skipped.length}`);
  console.log(`warnings: ${report.warnings.length}`);
  console.log(`errors: ${report.errors.length}`);

  for (const filePath of report.created) {
    console.log(`  ${createLabel}: ${filePath}`);
  }
  for (const filePath of report.updated) {
    console.log(`  ${updateLabel}: ${filePath}`);
  }
  for (const item of report.skipped) {
    console.log(`  skipped: ${item.path} - ${item.message}`);
  }
  for (const item of report.warnings) {
    console.error(`  warning: ${item.path} - ${item.message}`);
  }
  for (const item of report.errors) {
    console.error(`  error: ${item.path} - ${item.message}`);
  }
}

function printHelp(): void {
  console.log([
    "Usage: tsx scripts/sync-project-logs.ts [--vault PATH] [--date YYYY-MM-DD] [--dry-run]",
    "",
    "Reads Daliy/YYYY-MM-DD.md and writes Project/<Project>/01-日志/YYYY-MM-DD.md embeds.",
  ].join("\n"));
}

function localDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isTruthy(value: string | undefined): boolean {
  return value === "true" || value === "1";
}
