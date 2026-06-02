import esbuild from "esbuild";
import { mkdir, copyFile } from "node:fs/promises";
import path from "node:path";

const production = process.argv[2] === "production";
const pluginRoot = path.join("plugins", "project-log-sync");
const outputRoot = path.join(".obsidian", "plugins", "project-log-sync");

const context = await esbuild.context({
  banner: {
    js: "/* This file is generated from plugins/project-log-sync/src. */",
  },
  bundle: true,
  entryPoints: [path.join(pluginRoot, "src", "main.ts")],
  external: ["obsidian"],
  format: "cjs",
  logLevel: "info",
  minify: production,
  outfile: path.join(outputRoot, "main.js"),
  platform: "browser",
  sourcemap: production ? false : "inline",
  target: "es2022",
});

await copyStaticAssets();

if (production) {
  await context.rebuild();
  await context.dispose();
} else {
  await context.watch();
  console.log("Watching plugin source...");
}

async function copyStaticAssets() {
  await mkdir(outputRoot, { recursive: true });
  await Promise.all([
    copyFile(
      path.join(pluginRoot, "manifest.json"),
      path.join(outputRoot, "manifest.json"),
    ),
    copyFile(
      path.join(pluginRoot, "styles.css"),
      path.join(outputRoot, "styles.css"),
    ),
  ]);
}
