import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { checkInstalledConfigs, installForIdes } from "../src/installer/ide-configs.js";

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

describe("IDE auto-installer", () => {
  it("merges MCP configs non-destructively and preserves pre-existing servers & docs", () => {
    const dir = makeTempDir("stm-install-");
    const fakeServer = path.join(dir, "dist", "index.js");

    // Pre-existing Cursor MCP config and CLAUDE.md
    fs.mkdirSync(path.join(dir, ".cursor"), { recursive: true });
    fs.writeFileSync(
      path.join(dir, ".cursor", "mcp.json"),
      JSON.stringify({ mcpServers: { "existing-server": { command: "npx", args: ["existing"] } } }, null, 2)
    );
    fs.writeFileSync(path.join(dir, "CLAUDE.md"), "# My Existing Project Rules\n\nKeep code clean.\n");

    const actions = installForIdes(
      dir,
      ["cursor", "claude", "codex", "vscode", "windsurf", "antigravity"],
      fakeServer
    );
    expect(actions.length).toBe(12);

    // Cursor JSON preserved existing server
    const cursorJson = JSON.parse(fs.readFileSync(path.join(dir, ".cursor", "mcp.json"), "utf8")) as {
      mcpServers: Record<string, unknown>;
    };
    expect(cursorJson.mcpServers["existing-server"]).toBeDefined();
    expect(cursorJson.mcpServers["slop-to-master"]).toBeDefined();

    // CLAUDE.md preserved existing content and added marked block
    const claudeMd = fs.readFileSync(path.join(dir, "CLAUDE.md"), "utf8");
    expect(claudeMd).toContain("# My Existing Project Rules");
    expect(claudeMd).toContain("<!-- slop-to-master:start -->");
    expect(claudeMd).toContain("translate_prompt");

    // Codex TOML + AGENTS.md written cleanly
    const codexToml = fs.readFileSync(path.join(dir, ".codex", "config.toml"), "utf8");
    expect(codexToml).toContain("[mcp_servers.slop-to-master]");
    expect(codexToml).toContain('command = "node"');
    const agentsMd = fs.readFileSync(path.join(dir, "AGENTS.md"), "utf8");
    expect(agentsMd).toContain("translate_prompt");

    // VS Code uses "servers" root key
    const vscodeJson = JSON.parse(fs.readFileSync(path.join(dir, ".vscode", "mcp.json"), "utf8")) as {
      servers: Record<string, unknown>;
    };
    expect(vscodeJson.servers["slop-to-master"]).toBeDefined();

    // Windsurf MCP config written cleanly
    const windsurfJson = JSON.parse(fs.readFileSync(path.join(dir, ".windsurf", "mcp_config.json"), "utf8")) as {
      mcpServers: Record<string, unknown>;
    };
    expect(windsurfJson.mcpServers["slop-to-master"]).toBeDefined();

    // Re-running init is completely idempotent
    const secondRun = installForIdes(
      dir,
      ["cursor", "claude", "codex", "vscode", "windsurf", "antigravity"],
      fakeServer
    );
    expect(secondRun.every((a) => a.action === "unchanged")).toBe(true);

    // Doctor check reports all 6 IDEs configured
    const status = checkInstalledConfigs(dir);
    expect(status.length).toBe(6);
    expect(status.every((s) => s.configured)).toBe(true);
  });
});
