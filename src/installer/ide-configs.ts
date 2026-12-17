import fs from "node:fs";
import path from "node:path";
import type { IdeTarget, InstallAction } from "../types.js";

const MARKER_START = "<!-- slop-to-master:start -->";
const MARKER_END = "<!-- slop-to-master:end -->";

const AUTO_TRIGGER_RULE_BODY = `## Slop-to-Master Auto-Translator

When the user sends a short, casual, vague, or underspecified coding request (e.g., "make a login page", "fix the navbar", "build me a todo app") — **OR ANY Blender / 3D / Roblox Studio modeling or game request (even detailed ones)**:

1. **Before editing any files or running Blender/Studio tools**, call the \`translate_prompt\` tool from the \`slop-to-master\` MCP server with the user's raw prompt and the current workspace path.
2. If \`translate_prompt\` returns \`status: "needs_clarification"\`, ask the user those 1–3 concise multiple-choice questions first. Once they reply, call \`refine_with_answers\` to lock the Master Prompt Contract.
3. Once the status is \`ready\` (or \`already_clear\`), execute the Master Prompt Contract end-to-end—inspecting existing files first, respecting any Honesty Gate / Asset-Sourcing rules, implementing cleanly, and running the \`VERIFY\` checks before reporting back.
4. After creating or editing UI/website/code files, run \`audit_slop\` on the target folder and fix any P1/P2 AI-slop findings before presenting the result.
5. Skip \`translate_prompt\` only for simple factual questions or non-3D coding specs that already explicitly name target files, constraints, and verification steps.`;

function assertSafeTargetPath(baseDir: string, targetFile: string): void {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetFile);
  const sep = path.sep;
  if (resolvedTarget !== resolvedBase && !resolvedTarget.startsWith(resolvedBase.endsWith(sep) ? resolvedBase : resolvedBase + sep)) {
    throw new Error(`Refused to write outside target workspace: ${resolvedTarget}`);
  }
  // Refuse to write through any symbolic link (prevents symlink overwrite attacks)
  let current = resolvedTarget;
  while (current !== resolvedBase) {
    if (fs.existsSync(current)) {
      const stat = fs.lstatSync(current);
      if (stat.isSymbolicLink()) {
        throw new Error(`Refused to write through symbolic link: ${current}`);
      }
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
}

function ensureDir(baseDir: string, filePath: string): void {
  assertSafeTargetPath(baseDir, filePath);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

function upsertJsonMcpConfig(
  baseDir: string,
  filePath: string,
  rootKey: "mcpServers" | "servers",
  serverEntry: Record<string, unknown>
): "created" | "updated" | "unchanged" {
  ensureDir(baseDir, filePath);
  const existed = fs.existsSync(filePath);

  let data: Record<string, unknown> = {};
  if (existed) {
    try {
      const raw = fs.readFileSync(filePath, "utf8");
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        data = parsed as Record<string, unknown>;
      }
    } catch {
      const bakPath = `${filePath}.bak`;
      assertSafeTargetPath(baseDir, bakPath);
      fs.copyFileSync(filePath, bakPath);
      data = {};
    }
  }

  const existingMap =
    data[rootKey] && typeof data[rootKey] === "object" && !Array.isArray(data[rootKey])
      ? (data[rootKey] as Record<string, unknown>)
      : {};

  const prevSerialized = JSON.stringify(existingMap["slop-to-master"]);
  const nextSerialized = JSON.stringify(serverEntry);
  if (existed && prevSerialized === nextSerialized) {
    return "unchanged";
  }

  existingMap["slop-to-master"] = serverEntry;
  data[rootKey] = existingMap;
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, { encoding: "utf8", mode: 0o600 });
  return existed ? "updated" : "created";
}

function upsertMarkedMarkdown(baseDir: string, filePath: string, blockContent: string): "created" | "updated" | "unchanged" {
  ensureDir(baseDir, filePath);
  const markedBlock = `${MARKER_START}\n${blockContent}\n${MARKER_END}`;

  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, `${markedBlock}\n`, "utf8");
    return "created";
  }

  const current = fs.readFileSync(filePath, "utf8");
  const startIdx = current.indexOf(MARKER_START);
  const endIdx = current.indexOf(MARKER_END);

  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    const existingBlock = current.slice(startIdx, endIdx + MARKER_END.length);
    if (existingBlock === markedBlock) {
      return "unchanged";
    }
    const updated = current.slice(0, startIdx) + markedBlock + current.slice(endIdx + MARKER_END.length);
    fs.writeFileSync(filePath, updated, "utf8");
    return "updated";
  }

  const separator = current.endsWith("\n") ? "\n" : "\n\n";
  fs.writeFileSync(filePath, `${current}${separator}${markedBlock}\n`, "utf8");
  return "updated";
}

function escapeTomlString(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function upsertCodexTomlConfig(
  baseDir: string,
  filePath: string,
  scriptPath: string
): "created" | "updated" | "unchanged" {
  ensureDir(baseDir, filePath);
  const startMarker = "# slop-to-master:start";
  const endMarker = "# slop-to-master:end";
  const block = [
    startMarker,
    "[mcp_servers.slop-to-master]",
    'command = "node"',
    `args = ["${escapeTomlString(scriptPath)}", "serve"]`,
    endMarker,
  ].join("\n");

  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, `${block}\n`, { encoding: "utf8", mode: 0o600 });
    return "created";
  }

  const current = fs.readFileSync(filePath, "utf8");
  const startIdx = current.indexOf(startMarker);
  const endIdx = current.indexOf(endMarker);

  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    const existingBlock = current.slice(startIdx, endIdx + endMarker.length);
    if (existingBlock === block) {
      return "unchanged";
    }
    const updated = current.slice(0, startIdx) + block + current.slice(endIdx + endMarker.length);
    fs.writeFileSync(filePath, updated, { encoding: "utf8", mode: 0o600 });
    return "updated";
  }

  const separator = current.endsWith("\n") ? "\n" : "\n\n";
  fs.writeFileSync(filePath, `${current}${separator}${block}\n`, { encoding: "utf8", mode: 0o600 });
  return "updated";
}

function writeExactFile(baseDir: string, filePath: string, content: string): "created" | "updated" | "unchanged" {
  ensureDir(baseDir, filePath);
  if (fs.existsSync(filePath)) {
    const existing = fs.readFileSync(filePath, "utf8");
    if (existing === content) return "unchanged";
    fs.writeFileSync(filePath, content, "utf8");
    return "updated";
  }
  fs.writeFileSync(filePath, content, "utf8");
  return "created";
}

export function installForIdes(
  targetDir: string,
  ides: IdeTarget[],
  serverScriptPath: string
): InstallAction[] {
  const resolvedDir = path.resolve(targetDir);
  const resolvedScript = path.resolve(serverScriptPath);
  const actions: InstallAction[] = [];

  const stdioEntry = {
    command: "node",
    args: [resolvedScript, "serve"],
  };

  for (const ide of ides) {
    if (ide === "cursor") {
      const mcpPath = path.join(resolvedDir, ".cursor", "mcp.json");
      actions.push({
        ide,
        filePath: mcpPath,
        action: upsertJsonMcpConfig(resolvedDir, mcpPath, "mcpServers", stdioEntry),
        description: "Registered slop-to-master MCP server for Cursor",
      });

      const rulePath = path.join(resolvedDir, ".cursor", "rules", "slop-to-master.mdc");
      const cursorRule = [
        "---",
        "description: Automatically upgrade sloppy or vague user prompts into senior-dev Master Prompts via slop-to-master MCP.",
        "alwaysApply: true",
        "---",
        "",
        AUTO_TRIGGER_RULE_BODY,
        "",
      ].join("\n");
      actions.push({
        ide,
        filePath: rulePath,
        action: writeExactFile(resolvedDir, rulePath, cursorRule),
        description: "Installed always-on Cursor auto-trigger rule",
      });
    } else if (ide === "claude") {
      const mcpPath = path.join(resolvedDir, ".mcp.json");
      actions.push({
        ide,
        filePath: mcpPath,
        action: upsertJsonMcpConfig(resolvedDir, mcpPath, "mcpServers", stdioEntry),
        description: "Registered slop-to-master MCP server for Claude Code",
      });

      const claudeMdPath = path.join(resolvedDir, "CLAUDE.md");
      actions.push({
        ide,
        filePath: claudeMdPath,
        action: upsertMarkedMarkdown(resolvedDir, claudeMdPath, AUTO_TRIGGER_RULE_BODY),
        description: "Added slop-to-master auto-trigger section to CLAUDE.md",
      });
    } else if (ide === "codex") {
      const tomlPath = path.join(resolvedDir, ".codex", "config.toml");
      actions.push({
        ide,
        filePath: tomlPath,
        action: upsertCodexTomlConfig(resolvedDir, tomlPath, resolvedScript),
        description: "Registered slop-to-master MCP server for OpenAI Codex",
      });

      const agentsMdPath = path.join(resolvedDir, "AGENTS.md");
      actions.push({
        ide,
        filePath: agentsMdPath,
        action: upsertMarkedMarkdown(resolvedDir, agentsMdPath, AUTO_TRIGGER_RULE_BODY),
        description: "Added universal slop-to-master auto-trigger section to AGENTS.md",
      });
    } else if (ide === "vscode") {
      const mcpPath = path.join(resolvedDir, ".vscode", "mcp.json");
      actions.push({
        ide,
        filePath: mcpPath,
        action: upsertJsonMcpConfig(resolvedDir, mcpPath, "servers", {
          type: "stdio",
          ...stdioEntry,
        }),
        description: "Registered slop-to-master MCP server for VS Code",
      });

      const copilotPath = path.join(resolvedDir, ".github", "copilot-instructions.md");
      actions.push({
        ide,
        filePath: copilotPath,
        action: upsertMarkedMarkdown(resolvedDir, copilotPath, AUTO_TRIGGER_RULE_BODY),
        description: "Added slop-to-master auto-trigger section to Copilot instructions",
      });
    } else if (ide === "windsurf") {
      const mcpPath = path.join(resolvedDir, ".windsurf", "mcp_config.json");
      actions.push({
        ide,
        filePath: mcpPath,
        action: upsertJsonMcpConfig(resolvedDir, mcpPath, "mcpServers", stdioEntry),
        description: "Registered slop-to-master MCP server for Windsurf",
      });

      const rulePath = path.join(resolvedDir, ".windsurf", "rules", "slop-to-master.md");
      actions.push({
        ide,
        filePath: rulePath,
        action: writeExactFile(resolvedDir, rulePath, `${AUTO_TRIGGER_RULE_BODY}\n`),
        description: "Installed Windsurf auto-trigger rule",
      });
    } else if (ide === "antigravity") {
      const mcpPath = path.join(resolvedDir, ".antigravity", "mcp.json");
      actions.push({
        ide,
        filePath: mcpPath,
        action: upsertJsonMcpConfig(resolvedDir, mcpPath, "mcpServers", stdioEntry),
        description: "Registered slop-to-master MCP server for Antigravity",
      });

      const rulePath = path.join(resolvedDir, ".agents", "rules", "slop-to-master.md");
      actions.push({
        ide,
        filePath: rulePath,
        action: writeExactFile(resolvedDir, rulePath, `${AUTO_TRIGGER_RULE_BODY}\n`),
        description: "Installed Antigravity auto-trigger rule",
      });
    }
  }

  return actions;
}

export function checkInstalledConfigs(targetDir: string): Array<{ ide: IdeTarget; configured: boolean; mcpPath: string }> {
  const resolvedDir = path.resolve(targetDir);
  const targets: Array<{ ide: IdeTarget; mcpPath: string; format: "json" | "toml"; rootKey?: "mcpServers" | "servers" }> = [
    { ide: "cursor", mcpPath: path.join(resolvedDir, ".cursor", "mcp.json"), format: "json", rootKey: "mcpServers" },
    { ide: "claude", mcpPath: path.join(resolvedDir, ".mcp.json"), format: "json", rootKey: "mcpServers" },
    { ide: "codex", mcpPath: path.join(resolvedDir, ".codex", "config.toml"), format: "toml" },
    { ide: "vscode", mcpPath: path.join(resolvedDir, ".vscode", "mcp.json"), format: "json", rootKey: "servers" },
    { ide: "windsurf", mcpPath: path.join(resolvedDir, ".windsurf", "mcp_config.json"), format: "json", rootKey: "mcpServers" },
    { ide: "antigravity", mcpPath: path.join(resolvedDir, ".antigravity", "mcp.json"), format: "json", rootKey: "mcpServers" },
  ];

  return targets.map(({ ide, mcpPath, format, rootKey }) => {
    let configured = false;
    try {
      if (fs.existsSync(mcpPath)) {
        const raw = fs.readFileSync(mcpPath, "utf8");
        if (format === "toml") {
          configured = raw.includes("[mcp_servers.slop-to-master]");
        } else if (rootKey) {
          const parsed = JSON.parse(raw) as Record<string, unknown>;
          const map = parsed[rootKey] as Record<string, unknown> | undefined;
          configured = Boolean(map && map["slop-to-master"]);
        }
      }
    } catch {
      configured = false;
    }
    return { ide, configured, mcpPath };
  });
}
