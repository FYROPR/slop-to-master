# Slop-to-Master Translator

A **100% local, zero-API-key MCP server and universal IDE installer** that translates rough, casual ("sloppy") prompts into structured senior-developer **Master Prompt Contracts** right inside **Claude Code**, **OpenAI Codex**, **Cursor**, **VS Code / Copilot**, **Windsurf**, and **Antigravity**—with zero copy-pasting and any AI model (Claude, GPT, Gemini, etc.).

## Supported AI Tools (One-Command Setup)

| AI Tool | What `init` Configures Automatically |
|---|---|
| **Claude Code** | `.mcp.json` + `CLAUDE.md` |
| **OpenAI Codex** | `.codex/config.toml` + `AGENTS.md` |
| **Cursor** | `.cursor/mcp.json` + `.cursor/rules/slop-to-master.mdc` |
| **VS Code / Copilot** | `.vscode/mcp.json` + `.github/copilot-instructions.md` |
| **Windsurf** | `.windsurf/mcp_config.json` + `.windsurf/rules/slop-to-master.md` |
| **Antigravity** | `.antigravity/mcp.json` + `.agents/rules/slop-to-master.md` |

## How It Works

1. You type a rough prompt in your IDE (e.g., *"make me a cool login page"* or *"the navbar is broken on mobile"*).
2. Your IDE's AI automatically calls `translate_prompt` on the local `slop-to-master` MCP server.
3. The translator scans your project in `<500ms` (read-only, secret-safe), classifies the task archetype, scores prompt clarity (`0–100`), and:
   - Asks **1–3 short multiple-choice questions** *only* if a major architectural fork is ambiguous, then locks in your answers via `refine_with_answers`.
   - Outputs a complete **Master Prompt Contract** (`ROLE`, `GOAL`, `DETECTED WORKSPACE CONTEXT`, `SENIOR-DEV REQUIREMENTS`, `CONSTRAINTS`, `DONE WHEN`, `VERIFY`, `STOP RULES`) that the AI immediately executes end-to-end.

## Quick Start

```bash
npm install
npm run build
```

### 1. Preview a translation in your terminal

```bash
node dist/index.js preview "make me a cool login page"
```

### 2. Wire it into your IDE (one command)

```bash
# Configure all supported AI tools (Cursor, Claude Code, Codex, VS Code, Windsurf, Antigravity):
node dist/index.js init --dir "C:\path\to\your\project"

# Or pick specific tool(s):
node dist/index.js init --ide claude,codex,cursor --dir "C:\path\to\your\project"
```

### 3. Check setup health

```bash
node dist/index.js doctor --dir "C:\path\to\your\project"
```

## Free vs. Pro Tier

- **Free (Included):** All 6 core coding playbooks (`greenfield`, `feature`, `ui`, `bugfix`, `api`, `refactor`), workspace scanner, clarity scorer, and universal 6-IDE auto-installer.
- **Pro (License Key):** Unlocks the **Game Dev & 3D Pack** (`game` playbook, Roblox Studio + Blender PBR pipeline, anti-blob-mesh & raycast slope-grounding gates, outward face-normal checks, and multi-axis playtest verification).
  - [Get Pro Monthly (\$3/mo)](https://buy.polar.sh/polar_cl_SlZ0VXDWrCiQYiFzhPKFHZTQioOTTJxYJnj632I0pH4)
  - [Get Pro Lifetime (\$19 one-time)](https://buy.polar.sh/polar_cl_qTX0XJ9wzTe9KcWl1R1IsiBIiz92wVjPdbHCl2KzsrE)

```bash
# Activate a Pro license key:
node dist/index.js activate <YOUR_LICENSE_KEY>
node dist/index.js license
```

## MCP Tools & Prompts

| Surface | Name | Purpose |
|---|---|---|
| Tool | `translate_prompt` | Scans workspace, scores clarity, asks 0–3 high-impact questions or builds Master Prompt |
| Tool | `refine_with_answers` | Merges user's clarifying answers into a locked Master Prompt Contract |
| Tool | `scan_project` | Fast, read-only, secret-safe workspace snapshot |
| Tool | `list_playbooks` | Lists all 6 senior-dev playbooks (`greenfield`, `feature`, `ui`, `bugfix`, `api`, `refactor`) |
| Prompt | `/master` | Slash command to invoke the Slop-to-Master workflow explicitly |

## Scripts

- `npm run build` — Compile TypeScript to `dist/`
- `npm run typecheck` — Run strict TypeScript typechecking
- `npm test` — Run Vitest unit & MCP integration tests
