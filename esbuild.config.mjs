import esbuild from "esbuild";
import { mkdir, copyFile } from "node:fs/promises";
import path from "node:path";

const production = process.argv[2] === "production";
const plugins = [
  {
    id: "project-log-sync",
    root: path.join("plugins", "project-log-sync"),
  },
  {
    id: "ai-file-renamer",
    root: path.join("plugins", "ai-file-renamer"),
  },
];

const contexts = await Promise.all(
  plugins.map((plugin) => {
    const outputRoot = path.join(".obsidian", "plugins", plugin.id);
    return esbuild.context({
      banner: {
        js: `/* This file is generated from ${plugin.root}/src. */`,
      },
      bundle: true,
      entryPoints: [path.join(plugin.root, "src", "main.ts")],
      external: ["obsidian"],
      format: "cjs",
      logLevel: "info",
      minify: production,
      outfile: path.join(outputRoot, "main.js"),
      platform: "browser",
      sourcemap: production ? false : "inline",
      target: "es2022",
    });
  }),
);

await copyStaticAssets();

if (production) {
  await Promise.all(contexts.map((context) => context.rebuild()));
  await Promise.all(contexts.map((context) => context.dispose()));
} else {
  await Promise.all(contexts.map((context) => context.watch()));
  console.log("Watching plugin sources...");
}

async function copyStaticAssets() {
  await Promise.all(
    plugins.map(async (plugin) => {
      const outputRoot = path.join(".obsidian", "plugins", plugin.id);
      await mkdir(outputRoot, { recursive: true });
      await Promise.all([
        copyFile(
          path.join(plugin.root, "manifest.json"),
          path.join(outputRoot, "manifest.json"),
        ),
        copyFile(
          path.join(plugin.root, "styles.css"),
          path.join(outputRoot, "styles.css"),
        ),
      ]);
    }),
  );
}
