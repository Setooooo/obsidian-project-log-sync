type HarnessFile = {
  path: string;
  name: string;
  extension: string;
  basename: string;
};

type HarnessFolder = {
  path: string;
  name: string;
  kind: "folder";
  children: HarnessEntry[];
};

type HarnessEntry = HarnessFile | HarnessFolder;

type HarnessVault = {
  read(file: Pick<HarnessFile, "path">): Promise<string>;
  create(path: string, content: string): Promise<HarnessFile>;
  process(
    file: Pick<HarnessFile, "path">,
    updater: (content: string) => string | Promise<string>,
  ): Promise<string>;
  createFolder(path: string): Promise<void>;
  getAbstractFileByPath(path: string): HarnessEntry | null;
  getAllLoadedFiles(): HarnessEntry[];
  getMarkdownFiles(): HarnessFile[];
};

function normalizeVaultPath(path: string): string {
  return path.replaceAll("\\", "/").replace(/^\/+/, "").replace(/\/+/g, "/");
}

function parentPath(path: string): string {
  return path.split("/").slice(0, -1).join("/");
}

function folderSegments(path: string): string[] {
  const normalizedPath = normalizeVaultPath(path);
  const parts = normalizedPath.split("/").filter(Boolean);
  return parts.map((_, index) => parts.slice(0, index + 1).join("/"));
}

export function createActiveFile(path: string): HarnessFile {
  const normalizedPath = normalizeVaultPath(path);
  const name = normalizedPath.split("/").at(-1) ?? "";
  const dotIndex = name.lastIndexOf(".");
  const hasExtension = dotIndex > 0;

  return {
    path: normalizedPath,
    name,
    extension: hasExtension ? name.slice(dotIndex + 1) : "",
    basename: hasExtension ? name.slice(0, dotIndex) : name,
  };
}

function createFolderEntry(path: string): HarnessFolder {
  const normalizedPath = normalizeVaultPath(path);
  return {
    path: normalizedPath,
    name: normalizedPath.split("/").at(-1) ?? "",
    kind: "folder",
    children: [],
  };
}

export function createHarnessVault(initialFiles: Record<string, string> = {}) {
  const files = new Map<string, string>();
  const folders = new Set<string>();

  for (const [path, content] of Object.entries(initialFiles)) {
    const normalizedPath = normalizeVaultPath(path);
    for (const folder of folderSegments(parentPath(normalizedPath))) {
      folders.add(folder);
    }
    files.set(normalizedPath, content);
  }

  const vault: HarnessVault = {
    async read(file) {
      const path = normalizeVaultPath(file.path);
      const content = files.get(path);
      if (content === undefined) {
        throw new Error(`File does not exist: ${path}`);
      }
      return content;
    },

    async create(path, content) {
      const normalizedPath = normalizeVaultPath(path);
      if (files.has(normalizedPath)) {
        throw new Error(`File already exists: ${normalizedPath}`);
      }
      const parent = parentPath(normalizedPath);
      if (parent.length > 0 && !folders.has(parent)) {
        throw new Error(`Parent folder does not exist: ${parent}`);
      }
      files.set(normalizedPath, content);
      return createActiveFile(normalizedPath);
    },

    async process(file, updater) {
      const path = normalizeVaultPath(file.path);
      const content = files.get(path);
      if (content === undefined) {
        throw new Error(`File does not exist: ${path}`);
      }
      const updated = await updater(content);
      files.set(path, updated);
      return updated;
    },

    async createFolder(path) {
      const normalizedPath = normalizeVaultPath(path);
      if (folders.has(normalizedPath)) {
        throw new Error(`Folder already exists: ${normalizedPath}`);
      }
      if (files.has(normalizedPath)) {
        throw new Error(`File already exists: ${normalizedPath}`);
      }

      const parent = parentPath(normalizedPath);
      if (parent.length > 0 && !folders.has(parent)) {
        throw new Error(`Parent folder does not exist: ${parent}`);
      }

      folders.add(normalizedPath);
    },

    getAbstractFileByPath(path) {
      const normalizedPath = normalizeVaultPath(path);
      if (files.has(normalizedPath)) {
        return createActiveFile(normalizedPath);
      }
      if (folders.has(normalizedPath)) {
        return createFolderEntry(normalizedPath);
      }
      return null;
    },

    getAllLoadedFiles() {
      return [
        ...[...folders].sort((a, b) => a.localeCompare(b)).map(createFolderEntry),
        ...[...files.keys()].sort((a, b) => a.localeCompare(b)).map(createActiveFile),
      ];
    },

    getMarkdownFiles() {
      return [...files.keys()]
        .filter((path) => path.toLowerCase().endsWith(".md"))
        .sort((a, b) => a.localeCompare(b))
        .map(createActiveFile);
    },
  };

  return {
    app: { vault },
    vault,
    async readVaultFile(path: string) {
      return vault.read(createActiveFile(path));
    },
    async writeVaultFile(path: string, content: string) {
      const normalizedPath = normalizeVaultPath(path);
      for (const folder of folderSegments(parentPath(normalizedPath))) {
        folders.add(folder);
      }
      files.set(normalizedPath, content);
    },
    folders,
    async assertMissing(path: string) {
      if (files.has(normalizeVaultPath(path))) {
        throw new Error(`Expected file to be missing: ${normalizeVaultPath(path)}`);
      }
    },
  };
}
