import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { syncProjectLogs } from "../../project-log-sync/sync.mjs";

const vaultRoot = await mkdtemp(path.join(tmpdir(), "project-log-sync-demo-"));

try {
  await writeDemoDaily(vaultRoot);

  const report = await syncProjectLogs({
    vaultRoot,
    date: "2026-06-02",
    dryRun: true,
  });

  console.log("Temporary vault:");
  console.log(vaultRoot);
  console.log("\nDry-run report:");
  console.log(JSON.stringify(report, null, 2));

  const targetPath = path.join(
    vaultRoot,
    "Project",
    "JavaScript",
    "01-日志",
    "2026-06-02.md",
  );
  console.log("\nProject log exists after dry-run?");
  try {
    await readFile(targetPath, "utf8");
    console.log("yes");
  } catch (error) {
    console.log(error.code === "ENOENT" ? "no" : error.message);
  }
} finally {
  await rm(vaultRoot, { recursive: true, force: true });
}

async function writeDemoDaily(vaultRoot) {
  const dailyPath = path.join(vaultRoot, "Daliy", "2026-06-02.md");
  await mkdir(path.dirname(dailyPath), { recursive: true });
  await writeFile(
    dailyPath,
    [
      "### 19:46",
      "%% project:: JavaScript %%",
      "我今天学习 JavaScript：数组、对象，以及它们的操作方法。",
    ].join("\n"),
    "utf8",
  );
}
