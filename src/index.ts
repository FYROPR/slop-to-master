#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { translatePrompt } from "./engine/translator.js";
import { checkInstalledConfigs, installForIdes } from "./installer/ide-configs.js";
import { activateLicense, deactivateLicense, getLicenseStatus, type LicenseProvider } from "./license/manager.js";
import { auditWorkspaceSlop } from "./scanner/slop-audit.js";
import { startMcpServer } from "./server.js";
import type { IdeTarget } from "./types.js";

const ALL_IDES: IdeTarget[] = ["cursor", "claude", "codex", "vscode", "windsurf", "antigravity"];

function printHelp(): void {
  console.log(`
Slop-to-Master Translator (v1.0.0)
Turns sloppy prompts into senior-developer Master Prompts inside your AI coding IDE.

Usage:
  slop-to-master serve                                Start the MCP stdio server
  slop-to-master init [--ide <list|all>] [--dir <p>]  Install MCP config + auto-trigger rules
  slop-to-master preview "<prompt>" [--dir <p>]       Preview translation in the terminal
  slop-to-master audit [--dir <p>]                    Scan code/UI files for AI-slop tells (0-100 score)
  slop-to-master doctor [--dir <p>]                   Verify Node, build, and IDE configs
  slop-to-master activate <key> [--provider polar|lemonsqueezy] [--org <id>]
  slop-to-master license                              Show current Free / Pro license status
  slop-to-master deactivate                           Remove stored Pro license key

Options:
  --ide <targets>    Comma-separated list: cursor,claude,codex,vscode,windsurf,antigravity,all (default: all)
  --dir <path>       Target project workspace directory (default: current directory)
  --skip-questions   Skip clarifying questions in preview mode
  -h, --help         Show this help message
`.trim());
}

function getFlagValue(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx === -1 || idx + 1 >= args.length) return undefined;
  return args[idx + 1];
}

function parseIdeTargets(raw?: string): IdeTarget[] {
  if (!raw || raw.toLowerCase() === "all") return ALL_IDES;
  const parts = raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const valid: IdeTarget[] = [];
  for (const part of parts) {
    if (ALL_IDES.includes(part as IdeTarget)) {
      valid.push(part as IdeTarget);
    } else {
      throw new Error(`Unknown IDE target "${part}". Valid options: ${ALL_IDES.join(", ")}, all`);
    }
  }
  return valid.length > 0 ? valid : ALL_IDES;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const command = args[0] ?? "serve";

  if (command === "-h" || command === "--help" || command === "help") {
    printHelp();
    return;
  }

  if (command === "serve") {
    await startMcpServer();
    return;
  }

  if (command === "init") {
    const targetDir = getFlagValue(args, "--dir") ?? process.cwd();
    const ides = parseIdeTargets(getFlagValue(args, "--ide"));
    const currentFile = fileURLToPath(import.meta.url);
    const actions = installForIdes(targetDir, ides, currentFile);

    console.log(`\nSlop-to-Master setup complete for: ${path.resolve(targetDir)}\n`);
    for (const act of actions) {
      const badge =
        act.action === "created" ? "[CREATED]" : act.action === "updated" ? "[UPDATED]" : "[OK]     ";
      console.log(`  ${badge} (${act.ide}) ${act.description}`);
      console.log(`             -> ${act.filePath}`);
    }
    console.log(`\nRestart or reload your IDE to activate the slop-to-master MCP server.\n`);
    return;
  }

  if (command === "preview") {
    const targetDir = getFlagValue(args, "--dir") ?? process.cwd();
    const skipQuestions = args.includes("--skip-questions");
    // Collect positional args after "preview" that are not flag names/values
    const promptParts: string[] = [];
    for (let i = 1; i < args.length; i++) {
      if (args[i] === "--dir") {
        i++;
        continue;
      }
      if (args[i] === "--skip-questions") continue;
      promptParts.push(args[i]);
    }
    const prompt = promptParts.join(" ").trim();
    if (!prompt) {
      console.error('Error: Please provide a prompt. Example: slop-to-master preview "make me a cool login page"');
      process.exitCode = 1;
      return;
    }

    const result = translatePrompt({ prompt, workspacePath: targetDir, skipQuestions });
    console.log(`\n=== SLOP-TO-MASTER PREVIEW ===`);
    console.log(`Status:        ${result.status}`);
    console.log(`Archetype:     ${result.archetype}`);
    console.log(`Clarity Score: ${result.clarity.score}/100`);
    console.log(`Scan Time:     ${result.workspace.scanDurationMs}ms`);

    if (result.clarity.missingSignals.length > 0) {
      console.log(`\nMissing Senior-Dev Signals:`);
      for (const sig of result.clarity.missingSignals) {
        console.log(`  - ${sig}`);
      }
    }

    if (result.questions.length > 0) {
      console.log(`\nClarifying Questions (${result.questions.length}):`);
      result.questions.forEach((q, idx) => {
        console.log(`  ${idx + 1}. ${q.question}`);
        q.options.forEach((opt, optIdx) => {
          console.log(`     ${String.fromCharCode(65 + optIdx)}) ${opt}`);
        });
      });
    }

    console.log(`\n${result.masterPrompt}\n`);
    return;
  }

  if (command === "audit") {
    const targetPath = getFlagValue(args, "--dir") ?? args[1] ?? process.cwd();
    const report = auditWorkspaceSlop(targetPath);
    console.log(`\n=== SLOP-TO-MASTER AI-SLOP AUDIT ===`);
    console.log(`Scanned Files: ${report.scannedFiles} (${report.durationMs}ms)`);
    console.log(`Slop Score:    ${report.slopScore}/100 (${report.grade})`);
    if (report.notes.length > 0) {
      for (const note of report.notes) console.log(`Note: ${note}`);
    }
    if (report.findings.length === 0) {
      console.log(`\nNo AI-slop tells detected. Nice and clean!\n`);
    } else {
      console.log(`\nFindings (${report.findings.length}):`);
      for (const f of report.findings) {
        console.log(`  [${f.severity}] (${f.category}) ${f.file}:${f.line} — ${f.message}`);
        console.log(`        Fix: ${f.fix}`);
      }
      console.log("");
    }
    return;
  }

  if (command === "doctor") {
    const targetDir = getFlagValue(args, "--dir") ?? process.cwd();
    const currentFile = fileURLToPath(import.meta.url);
    const configs = checkInstalledConfigs(targetDir);

    console.log(`\n=== SLOP-TO-MASTER DOCTOR ===`);
    console.log(`Node Version:  ${process.version}`);
    console.log(`Server Binary: ${currentFile} (${fs.existsSync(currentFile) ? "OK" : "MISSING"})`);
    console.log(`Workspace:     ${path.resolve(targetDir)}\n`);
    console.log(`IDE Registrations:`);
    for (const cfg of configs) {
      console.log(`  - ${cfg.ide.padEnd(12)} ${cfg.configured ? "CONFIGURED" : "not configured"} (${cfg.mcpPath})`);
    }
    console.log("");
    return;
  }

  if (command === "activate") {
    const key = args[1];
    if (!key || key.startsWith("--")) {
      console.error("Error: Please provide a license key. Example: slop-to-master activate <your-key>");
      process.exitCode = 1;
      return;
    }
    const providerRaw = (getFlagValue(args, "--provider") ?? "polar").toLowerCase();
    if (providerRaw !== "polar" && providerRaw !== "lemonsqueezy") {
      console.error('Error: --provider must be "polar" or "lemonsqueezy".');
      process.exitCode = 1;
      return;
    }
    const orgId = getFlagValue(args, "--org");
    const result = await activateLicense(key, providerRaw as LicenseProvider, orgId);
    if (!result.ok) {
      console.error(`Activation failed: ${result.message}`);
      process.exitCode = 1;
      return;
    }
    console.log(result.message);
    return;
  }

  if (command === "license") {
    const status = getLicenseStatus();
    console.log(`\n=== SLOP-TO-MASTER LICENSE ===`);
    console.log(`Tier:   ${status.isPro ? "PRO (All playbooks unlocked)" : "FREE (6 core coding playbooks)"}`);
    if (status.isPro) {
      console.log(`Source: ${status.source}${status.provider ? ` (${status.provider})` : ""}`);
      if (status.expiresAt) console.log(`Expires: ${status.expiresAt}`);
    } else {
      console.log(`Upgrade to Pro ($3/mo or $19 lifetime) to unlock all 10 Pro Packs:`);
      console.log(`  Video Gen | Image Gen | Game Dev & 3D | AI Agents | SaaS & Billing | Mobile | Security | DevOps | Database | Automation`);
    }
    console.log("");
    return;
  }

  if (command === "deactivate") {
    const removed = deactivateLicense();
    console.log(removed ? "Pro license deactivated." : "No stored Pro license found.");
    return;
  }

  console.error(`Unknown command: "${command}"`);
  printHelp();
  process.exitCode = 1;
}

main().catch((err) => {
  console.error("slop-to-master error:", err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
