import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { syncProjectLogs } from "../../project-log-sync/sync.mjs";

const vaultRoot = await mkdtemp(path.join(tmpdir(), "project-log-sync-demo-"));

try {
  const dailyPath = path.join(vaultRoot, "Daliy", "2026-06-02.md");
  await mkdir(path.dirname(dailyPath), { recursive: true });
  await writeFile(
    dailyPath,
    [
      "### 19:46",
      "%% project:: JavaScript, Obsidian %%",
      "我今天学习 JavaScript：数组、对象，以及它们的操作方法。",
      "",
      "### 20:46",
      "%% project:: JavaScript %%",
      "我完成了 How to code 的课程，并记录学习反思。",
    ].join("\n"),
    "utf8",
  );

  const report = await syncProjectLogs({
    vaultRoot,
    date: "2026-06-02",
    dryRun: false,
  });

  const jsProjectLog = await readFile(
    path.join(vaultRoot, "Project", "JavaScript", "01-日志", "2026-06-02.md"),
    "utf8",
  );
  const obsidianProjectLog = await readFile(
    path.join(vaultRoot, "Project", "Obsidian", "01-日志", "2026-06-02.md"),
    "utf8",
  );

  console.log("Temporary vault:");
  console.log(vaultRoot);
  console.log("\nWrite report:");
  console.log(JSON.stringify(report, null, 2));
  console.log("\nProject/JavaScript/01-日志/2026-06-02.md:");
  console.log(jsProjectLog);
  console.log("\nProject/Obsidian/01-日志/2026-06-02.md:");
  console.log(obsidianProjectLog);
} finally {
  await rm(vaultRoot, { recursive: true, force: true });
}
