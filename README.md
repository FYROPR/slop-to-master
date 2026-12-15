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

## Free vs. Pro Tier (16 Specialized Playbooks)

### Free (Always Included — 6 Core Coding Playbooks + Anti-AI-Slop Engine)
- `greenfield` · `feature` · `ui` · `bugfix` · `api` · `refactor`
- **Built-In Anti-AI-Slop Guardrails:** Automatically bans telltale AI clichés (purple/indigo neon gradients, cookie-cutter 3-card icon grids, buzzword copy like *"delve / elevate / seamless / unlock"*, tutorial comments, log emojis, premature abstractions, and hollow tests).
- **Placebo-Phrase Translator:** Catches ineffective prompt habits (*"make no mistakes"*, *"make it 100x better"*, *"act as a 10x expert"*, *"make it pop"*, *"production ready"*) and converts them into concrete verification gates or asks targeted diagnostic questions about what actually needs improving.
- Fast secret-safe workspace scanner, clarity scorer (`0–100`), contradiction & scope-overload detection, and universal 6-IDE auto-installer.

### Pro (License Key — 10 High-Impact Pro Packs)
- **`video` — Programmatic Video Generation with Code:** Remotion, FFmpeg, Manim, Canvas/WebCodecs (16:9 / 9:16 safe margins, spring easing, audio sync, H.264 `yuv420p` render + keyframe visual QA).
- **`image` — Programmatic Image, Graphics & Generative Art:** Satori/OG cards, Sharp/Canvas, SVG, GLSL shaders, and AI Image APIs (`2x` retina crispness, font loading, zero text clipping, visual QA).
- **`game` — Game Dev & 3D Pipelines:** Roblox Studio + Blender PBR, Unity, Godot, Three.js (anti-blob-mesh rule, outward face normals, raycast slope grounding, 4-axis live playtest).
- **`ai_agent` — AI Apps, Agents, Tool Calling & RAG:** Official Gemini/OpenAI/Claude/MCP SDKs, Zod structured outputs, streaming, retries, `maxSteps` guards, and prompt-injection hygiene.
- **`saas` — Full-Stack SaaS, Auth & Payments:** Stripe / Polar.sh / Lemon Squeezy verified webhooks, idempotency, RBAC, and server-side security checks.
- **`mobile` — Mobile Apps (iOS, Android & PWA):** React Native / Expo, Flutter, SwiftUI (safe areas, keyboard avoidance, ≥44pt tap targets, offline states, secure native token storage).
- **`security` — Security Audit & Backend Hardening:** OWASP Top 10, IDOR/SQLi/XSS/SSRF defense, strict CORS/CSP/cookies, rate limiting, symlink/path guards, and CVE patching.
- **`devops` — DevOps, Docker & CI/CD:** Multi-stage non-root Dockerfiles, `.dockerignore`, healthchecks, GitHub Actions gates, and zero-secret container layers.
- **`database` — Database Architecture & Performance:** Postgres/Prisma/Drizzle/Supabase RLS, composite indexes, N+1 elimination, and safe reversible migrations.
- **`automation` — Data Pipelines, ETL & Browser Automation:** Playwright/Python pipelines, semantic selectors, backoff/rate-limits, and Zod/Pydantic schema validation.

- **[Get Pro Monthly (\$3/mo)](https://buy.polar.sh/polar_cl_SlZ0VXDWrCiQYiFzhPKFHZTQioOTTJxYJnj632I0pH4)**
- **[Get Pro Lifetime (\$19 one-time)](https://buy.polar.sh/polar_cl_qTX0XJ9wzTe9KcWl1R1IsiBIiz92wVjPdbHCl2KzsrE)**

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
| Tool | `audit_slop` | Deterministically scans files for AI-slop tells (0–100 Slop Score + exact `file:line` fixes) |
| Tool | `list_playbooks` | Lists all 16 playbooks (6 Free + 10 Pro) with unlock status |
| Prompt | `/master` | Slash command to invoke the Slop-to-Master workflow explicitly |

## Scripts

- `npm run build` — Compile TypeScript to `dist/`
- `npm run typecheck` — Run strict TypeScript typechecking
- `npm test` — Run Vitest unit & MCP integration tests
