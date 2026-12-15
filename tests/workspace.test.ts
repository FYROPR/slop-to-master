import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { isSecretFile, scanWorkspace } from "../src/scanner/workspace.js";

const tempDirs: string[] = [];

function makeTempDir(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe("workspace scanner", () => {
  it("identifies secret files reliably", () => {
    expect(isSecretFile(".env")).toBe(true);
    expect(isSecretFile(".env.local")).toBe(true);
    expect(isSecretFile("private.key")).toBe(true);
    expect(isSecretFile("cert.pem")).toBe(true);
    expect(isSecretFile("credentials.json")).toBe(true);
    expect(isSecretFile("package.json")).toBe(false);
    expect(isSecretFile("index.ts")).toBe(false);
  });

  it("detects empty folder as greenfield and scans under 500ms", () => {
    const dir = makeTempDir("stm-empty-");
    const ctx = scanWorkspace(dir);

    expect(ctx.exists).toBe(true);
    expect(ctx.isGreenfield).toBe(true);
    expect(ctx.fileTree).toEqual([]);
    expect(ctx.scanDurationMs).toBeLessThan(500);
  });

  it("detects frameworks, scripts, languages and excludes secret files", () => {
    const dir = makeTempDir("stm-node-");
    fs.writeFileSync(
      path.join(dir, "package.json"),
      JSON.stringify({
        name: "demo-web-app",
        dependencies: { react: "^19.0.0", tailwindcss: "^4.0.0" },
        devDependencies: { typescript: "^5.7.0", vitest: "^3.0.0", vite: "^6.0.0" },
        scripts: { dev: "vite", build: "vite build", test: "vitest run", lint: "eslint ." },
      })
    );
    fs.writeFileSync(path.join(dir, ".env"), "SECRET_KEY=super-secret");
    fs.writeFileSync(path.join(dir, "server.key"), "PRIVATE");
    fs.mkdirSync(path.join(dir, "src"), { recursive: true });
    fs.writeFileSync(path.join(dir, "src", "App.tsx"), "export function App() { return null; }");
    fs.mkdirSync(path.join(dir, "node_modules", "fake-pkg"), { recursive: true });
    fs.writeFileSync(path.join(dir, "node_modules", "fake-pkg", "index.js"), "");

    const ctx = scanWorkspace(dir);

    expect(ctx.exists).toBe(true);
    expect(ctx.isGreenfield).toBe(false);
    expect(ctx.projectName).toBe("demo-web-app");
    expect(ctx.languages).toContain("TypeScript");
    expect(ctx.frameworks).toEqual(expect.arrayContaining(["React", "Tailwind CSS", "Vite", "Vitest"]));
    expect(ctx.scripts.build).toBe("vite build");
    expect(ctx.hasTests).toBe(true);
    expect(ctx.fileTree).not.toContain(".env");
    expect(ctx.fileTree).not.toContain("server.key");
    expect(ctx.fileTree.some((p) => p.includes("node_modules"))).toBe(false);
    expect(ctx.scanDurationMs).toBeLessThan(500);
  });

  it("handles missing or omitted workspace path gracefully without scanning host cwd", () => {
    const omitted = scanWorkspace(undefined);
    expect(omitted.exists).toBe(false);
    expect(omitted.isGreenfield).toBe(true);

    const missing = path.join(os.tmpdir(), `does-not-exist-${Date.now()}`);
    const ctx = scanWorkspace(missing);

    expect(ctx.exists).toBe(false);
    expect(ctx.notes.length).toBeGreaterThan(0);
  });
});
