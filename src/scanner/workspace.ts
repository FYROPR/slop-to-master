import fs from "node:fs";
import path from "node:path";
import type { PackageManager, WorkspaceContext } from "../types.js";

const IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  ".next",
  ".nuxt",
  ".svelte-kit",
  ".turbo",
  ".cache",
  "coverage",
  "__pycache__",
  ".venv",
  "venv",
  "target",
  "vendor",
  ".idea",
  ".vs",
]);

const SECRET_PATTERNS: RegExp[] = [
  /^\.env(\..+)?$/i,
  /\.pem$/i,
  /\.key$/i,
  /\.p12$/i,
  /\.pfx$/i,
  /id_rsa/i,
  /id_ed25519/i,
  /credentials/i,
  /secrets?\.(json|ya?ml|toml|txt|env)$/i,
];

// Files that indicate an Electron/IDE installation directory rather than a user's project
const HOST_APP_MARKERS = new Set([
  "Antigravity.exe",
  "Code.exe",
  "Cursor.exe",
  "chrome_100_percent.pak",
  "LICENSES.chromium.html",
  "resources.pak",
]);

const MAX_DEPTH = 3;
const MAX_ENTRIES = 200;

export function isSecretFile(fileName: string): boolean {
  return SECRET_PATTERNS.some((pattern) => pattern.test(fileName));
}

function isHostInstallDirectory(dir: string): boolean {
  try {
    const names = fs.readdirSync(dir);
    let hits = 0;
    for (const name of names) {
      if (HOST_APP_MARKERS.has(name)) hits++;
    }
    return hits >= 2;
  } catch {
    return false;
  }
}

function safeReadJson(filePath: string): Record<string, unknown> | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

function safeReadText(filePath: string, maxBytes = 8192): string | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const fd = fs.openSync(filePath, "r");
    try {
      const buffer = Buffer.alloc(maxBytes);
      const bytesRead = fs.readSync(fd, buffer, 0, maxBytes, 0);
      return buffer.subarray(0, bytesRead).toString("utf8");
    } finally {
      fs.closeSync(fd);
    }
  } catch {
    return null;
  }
}

function detectFrameworksFromDeps(deps: Record<string, unknown>): string[] {
  const keys = new Set(Object.keys(deps));
  const detected: string[] = [];

  const rules: Array<[string, string]> = [
    ["next", "Next.js"],
    ["react", "React"],
    ["vue", "Vue"],
    ["nuxt", "Nuxt"],
    ["svelte", "Svelte"],
    ["@sveltejs/kit", "SvelteKit"],
    ["astro", "Astro"],
    ["vite", "Vite"],
    ["tailwindcss", "Tailwind CSS"],
    ["express", "Express"],
    ["fastify", "Fastify"],
    ["hono", "Hono"],
    ["@nestjs/core", "NestJS"],
    ["prisma", "Prisma"],
    ["drizzle-orm", "Drizzle ORM"],
    ["@supabase/supabase-js", "Supabase"],
    ["firebase", "Firebase"],
    ["three", "Three.js"],
    ["phaser", "Phaser"],
    ["electron", "Electron"],
    ["@modelcontextprotocol/sdk", "MCP SDK"],
    ["vitest", "Vitest"],
    ["jest", "Jest"],
    ["playwright", "Playwright"],
    ["@playwright/test", "Playwright"],
  ];

  for (const [pkg, label] of rules) {
    if (keys.has(pkg)) detected.push(label);
  }
  return detected;
}

function detectPackageManager(rootPath: string, hasPackageJson: boolean): PackageManager {
  if (fs.existsSync(path.join(rootPath, "pnpm-lock.yaml"))) return "pnpm";
  if (fs.existsSync(path.join(rootPath, "yarn.lock"))) return "yarn";
  if (fs.existsSync(path.join(rootPath, "bun.lockb")) || fs.existsSync(path.join(rootPath, "bun.lock"))) {
    return "bun";
  }
  if (fs.existsSync(path.join(rootPath, "package-lock.json")) || hasPackageJson) return "npm";
  if (fs.existsSync(path.join(rootPath, "poetry.lock"))) return "poetry";
  if (fs.existsSync(path.join(rootPath, "pyproject.toml")) || fs.existsSync(path.join(rootPath, "requirements.txt"))) {
    return "pip";
  }
  if (fs.existsSync(path.join(rootPath, "Cargo.toml"))) return "cargo";
  if (fs.existsSync(path.join(rootPath, "go.mod"))) return "go";
  return "unknown";
}

export function scanWorkspace(workspacePath?: string): WorkspaceContext {
  const start = performance.now();

  const makePromptOnly = (reason: string, rootLabel = ""): WorkspaceContext => ({
    rootPath: rootLabel,
    exists: false,
    isGreenfield: true,
    projectName: "prompt-only",
    languages: [],
    frameworks: [],
    packageManager: "unknown",
    scripts: {},
    topLevelEntries: [],
    fileTree: [],
    hasGit: false,
    hasTests: false,
    scanDurationMs: Math.round(performance.now() - start),
    notes: [reason],
  });

  // Never blindly scan the host IDE's binary directory if workspacePath wasn't provided
  if (!workspacePath || !workspacePath.trim()) {
    return makePromptOnly("No workspace path provided; running in prompt-only greenfield mode.");
  }

  const resolvedRoot = path.resolve(workspacePath);
  if (!fs.existsSync(resolvedRoot) || !fs.statSync(resolvedRoot).isDirectory()) {
    return makePromptOnly(
      `Workspace path "${resolvedRoot}" was not found; falling back to prompt-only mode.`,
      resolvedRoot
    );
  }

  if (isHostInstallDirectory(resolvedRoot)) {
    return makePromptOnly(
      `Ignored IDE/application install directory ("${resolvedRoot}"); running in prompt-only mode.`,
      resolvedRoot
    );
  }

  const base: WorkspaceContext = {
    rootPath: resolvedRoot,
    exists: true,
    isGreenfield: true,
    projectName: path.basename(resolvedRoot) || "project",
    languages: [],
    frameworks: [],
    packageManager: "unknown",
    scripts: {},
    topLevelEntries: [],
    fileTree: [],
    hasGit: fs.existsSync(path.join(resolvedRoot, ".git")),
    hasTests: false,
    scanDurationMs: 0,
    notes: [],
  };

  const languages = new Set<string>();
  const frameworks = new Set<string>();
  const fileTree: string[] = [];
  const topLevelEntries: string[] = [];

  const walk = (dir: string, relPrefix: string, depth: number): void => {
    if (depth > MAX_DEPTH || fileTree.length >= MAX_ENTRIES) return;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }

    entries.sort((a, b) => {
      if (a.isDirectory() && !b.isDirectory()) return -1;
      if (!a.isDirectory() && b.isDirectory()) return 1;
      return a.name.localeCompare(b.name);
    });

    for (const entry of entries) {
      if (fileTree.length >= MAX_ENTRIES) break;
      if (isSecretFile(entry.name)) continue;
      if (entry.isDirectory() && IGNORED_DIRS.has(entry.name)) continue;

      const relPath = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
      if (depth === 0) {
        topLevelEntries.push(entry.isDirectory() ? `${entry.name}/` : entry.name);
      }

      if (entry.isDirectory()) {
        fileTree.push(`${relPath}/`);
        if (/(^|\/)(test|tests|__tests__|spec|e2e)$/i.test(relPath)) {
          base.hasTests = true;
        }
        walk(path.join(dir, entry.name), relPath, depth + 1);
      } else {
        fileTree.push(relPath);
        const ext = path.extname(entry.name).toLowerCase();
        if (ext === ".ts" || ext === ".tsx") languages.add("TypeScript");
        else if (ext === ".js" || ext === ".jsx" || ext === ".mjs" || ext === ".cjs") languages.add("JavaScript");
        else if (ext === ".py") languages.add("Python");
        else if (ext === ".rs") languages.add("Rust");
        else if (ext === ".go") languages.add("Go");
        else if (ext === ".cs") languages.add("C#");
        else if (ext === ".java") languages.add("Java");
        else if (ext === ".lua" || ext === ".luau") languages.add("Luau");
        else if (ext === ".rbxl" || ext === ".rbxlx" || ext === ".rbxm") frameworks.add("Roblox Studio");
        else if (ext === ".blend") frameworks.add("Blender");
        else if (ext === ".html" || ext === ".css") languages.add("HTML/CSS");

        if (/\.(test|spec)\.[jt]sx?$|_test\.go$|test_.*\.py$/i.test(entry.name)) {
          base.hasTests = true;
        }
      }
    }
  };

  walk(resolvedRoot, "", 0);

  // Inspect package.json
  const pkgPath = path.join(resolvedRoot, "package.json");
  const pkg = safeReadJson(pkgPath);
  const hasPackageJson = pkg !== null;

  if (pkg) {
    if (typeof pkg.name === "string" && pkg.name.trim()) {
      base.projectName = pkg.name.trim();
    }
    const allDeps: Record<string, unknown> = {
      ...(typeof pkg.dependencies === "object" && pkg.dependencies ? (pkg.dependencies as Record<string, unknown>) : {}),
      ...(typeof pkg.devDependencies === "object" && pkg.devDependencies ? (pkg.devDependencies as Record<string, unknown>) : {}),
    };
    for (const fw of detectFrameworksFromDeps(allDeps)) {
      frameworks.add(fw);
    }
    if ("typescript" in allDeps || fs.existsSync(path.join(resolvedRoot, "tsconfig.json"))) {
      languages.add("TypeScript");
    } else if (languages.size === 0) {
      languages.add("JavaScript");
    }
    if (typeof pkg.scripts === "object" && pkg.scripts) {
      for (const [key, val] of Object.entries(pkg.scripts as Record<string, unknown>)) {
        if (typeof val === "string") {
          base.scripts[key] = val;
        }
      }
      if (base.scripts.test) base.hasTests = true;
    }
  }

  // Inspect Python manifests
  const pyproject = safeReadText(path.join(resolvedRoot, "pyproject.toml"));
  const requirements = safeReadText(path.join(resolvedRoot, "requirements.txt"));
  if (pyproject || requirements) {
    languages.add("Python");
    const combined = `${pyproject ?? ""}\n${requirements ?? ""}`.toLowerCase();
    if (combined.includes("fastapi")) frameworks.add("FastAPI");
    if (combined.includes("django")) frameworks.add("Django");
    if (combined.includes("flask")) frameworks.add("Flask");
    if (combined.includes("pytest")) {
      frameworks.add("pytest");
      base.hasTests = true;
      base.scripts.test ??= "pytest";
    }
  }

  // Inspect Rust / Go manifests
  if (fs.existsSync(path.join(resolvedRoot, "Cargo.toml"))) {
    languages.add("Rust");
    base.scripts.build ??= "cargo build";
    base.scripts.test ??= "cargo test";
  }
  if (fs.existsSync(path.join(resolvedRoot, "go.mod"))) {
    languages.add("Go");
    base.scripts.build ??= "go build ./...";
    base.scripts.test ??= "go test ./...";
  }

  base.packageManager = detectPackageManager(resolvedRoot, hasPackageJson);
  base.languages = Array.from(languages);
  base.frameworks = Array.from(frameworks);
  base.topLevelEntries = topLevelEntries;
  base.fileTree = fileTree;

  const nonDocEntries = topLevelEntries.filter(
    (entry) => !/^(README|LICENSE|DESIGN|\.gitignore|\.git)/i.test(entry)
  );
  base.isGreenfield = nonDocEntries.length === 0;
  if (base.isGreenfield) {
    base.notes.push("Workspace is empty/greenfield — ready for a fresh project scaffold.");
  }

  base.scanDurationMs = Math.round(performance.now() - start);
  return base;
}
