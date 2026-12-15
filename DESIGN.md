# Slop-to-Master Translator — Design Document

## 1. Understanding Summary

- **What is being built:** **Slop-to-Master Translator** (`slop-to-master`), a local MCP server and one-command IDE setup tool that automatically turns rough, casual ("sloppy") user prompts into structured, senior-developer Master Prompts inside AI coding tools.
- **Why it exists:** Most people know *what* they want to build, not *how* to write engineering specifications for an AI—leading to incomplete, fragile outputs and repetitive back-and-forth.
- **Who it is for:** Everyday users and developers using AI coding IDEs and agents (**Cursor**, **Antigravity**, **VS Code**, **Claude Code**) who want their AI to reliably one-shot ideas without copy-pasting prompts between tools.
- **Core workflow:** User writes a sloppy prompt → the IDE AI automatically calls `translate_prompt` → the translator scans the workspace, classifies intent, asks 1–3 short clarifying questions *only* when a major fork is ambiguous, and produces a complete Master Prompt Contract for the AI to execute.
- **Zero-key architecture:** Runs 100% locally with **no extra API keys**—it empowers the IDE's own AI with deterministic codebase intelligence, prompt-clarity diagnostics, and senior-dev playbooks.
- **Explicit non-goals (v1):** No cloud backend, no SaaS/auth, no browser extension for ChatGPT/Claude web chat, no companion web dashboard, and no separate LLM API billing.

## 2. Assumptions & Non-Functional Requirements

- **Performance:** Workspace scanning and prompt analysis complete in **< 500ms** on typical repositories (via depth/entry caps and ignoring `node_modules`, `.git`, build folders).
- **Privacy & Security:** Strictly local and read-only during analysis. Never reads `.env*`, `*.pem`, `*.key`, `credentials*`, or `secrets*`. Makes zero outbound network calls.
- **Runtime & Compatibility:** Built in **TypeScript (Node.js ≥ 18)** using the official `@modelcontextprotocol/sdk` over `stdio` transport; cross-platform (Windows, macOS, Linux).
- **Maintenance & Testing:** Lightweight modular codebase with deterministic Vitest unit and MCP smoke tests.

## 3. Decision Log

| # | Decision | Alternatives Considered | Rationale |
|---|----------|------------------------|-----------|
| 1 | **Target AI coding IDEs & agents** (Cursor, Antigravity, VS Code, Claude Code) via MCP + IDE rules | Browser extension for web chats; standalone all-in-one web app; desktop global hotkey overlay | User selected coding IDEs & agents; enables zero copy-paste and direct codebase awareness. |
| 2 | **Smart auto-upgrade + quick check** (1–3 clarifying questions only on major forks) | Fully automatic one-shot (no questions); always preview & require approval | Prevents wrong architectural guesses while staying fast and frictionless for clear requests. |
| 3 | **100% local, zero extra API keys** (powered by host IDE's AI) | BYOK LLM API calls inside MCP server; hybrid local + BYOK | Zero cost, zero secret management, instant local speed, and complete privacy. |
| 4 | **Approach A: Smart MCP Server + One-Command IDE Auto-Installer** | Pure MCP server only (manual JSON setup); MCP server + local web dashboard | Eliminates manual config friction so the AI auto-triggers the translator, while avoiding v1 scope creep (YAGNI). |

## 4. Final Design

### 4.1 Architecture & Package Layout

```text
slop-to-master/
├── package.json
├── tsconfig.json
├── vitest.config.ts
├── DESIGN.md
├── README.md
├── src/
│   ├── index.ts              # CLI entry (serve | init | preview | doctor)
│   ├── server.ts             # MCP stdio server (4 tools + /master prompt)
│   ├── types.ts              # Shared TypeScript interfaces
│   ├── scanner/
│   │   └── workspace.ts      # Fast, read-only project scanner (<500ms, secret-safe)
│   ├── engine/
│   │   ├── classifier.ts     # Intent archetype classifier + clarity score (0–100)
│   │   ├── playbooks.ts      # Senior-dev playbooks (Greenfield, Feature, UI, Bug, API, Refactor)
│   │   ├── questions.ts      # Smart fork detector (0–3 targeted clarifying questions)
│   │   └── translator.ts     # Master Prompt Contract builder + refinement engine
│   └── installer/
│       └── ide-configs.ts    # Non-destructive MCP + rule installer (Cursor, Claude Code, VS Code, Antigravity)
└── tests/
    ├── workspace.test.ts
    ├── engine.test.ts
    ├── installer.test.ts
    └── server.test.ts
```

### 4.2 MCP Surface

**Tools:**
1. `translate_prompt({ prompt, workspacePath?, skipQuestions? })`
   - Scans the workspace, classifies intent, scores clarity (0–100), and returns:
     - `status: "needs_clarification"` + 1–3 concise multiple-choice questions + `sessionDraft` (when major forks exist and `skipQuestions` is false).
     - `status: "ready"` + full **Master Prompt Contract** + AI execution instructions.
     - `status: "already_clear"` + light verification/constraint polish (when Clarity Score ≥ 80).
2. `refine_with_answers({ prompt, answers, workspacePath? })`
   - Incorporates user answers into the detected context and returns the locked `status: "ready"` Master Prompt Contract.
3. `scan_project({ workspacePath })`
   - Returns a structured, secret-safe snapshot of the workspace (stack, language, package manager, scripts, top-level tree, git presence, greenfield flag).
4. `list_playbooks()`
   - Lists available engineering playbooks and what each covers.

**MCP Prompt:**
- `master` (`/master`) — Slash command that instructs the IDE AI to run the Slop-to-Master translation flow on the user's message.

### 4.3 Translation Engine Flow

1. **Workspace Scan (`workspace.ts`):**
   - Inspects manifests (`package.json`, `pyproject.toml`, `requirements.txt`, `Cargo.toml`, `go.mod`, `README.md`), detects frameworks (Next.js, React, Vite, Tailwind, Express, FastAPI, etc.), package manager, and available scripts (`dev`, `build`, `test`, `lint`, `typecheck`).
   - Walks directory tree up to depth 3 / max 200 entries, excluding `node_modules`, `.git`, `dist`, `build`, `.next`, and all secret file patterns (`.env*`, `*.pem`, `*.key`, `*secret*`, `*credential*`).
   - Detects empty/greenfield folders gracefully.
2. **Classification & Clarity Scoring (`classifier.ts`):**
   - Classifies into 6 archetypes: `greenfield`, `feature`, `ui`, `bugfix`, `api`, `refactor`.
   - Scores clarity from 0–100 across 5 senior-dev signals: concrete goal, target scope/files, constraints/edge cases, UX/data details, and verification criteria.
3. **Clarifying Gate (`questions.ts`):**
   - Evaluates archetype-specific high-impact forks (e.g., greenfield stack/platform, auth persistence vs. UI-only, bug reproduction context, data storage choice).
   - Emits at most **3** short multiple-choice questions, skipping any question already answered by the prompt or detected from the workspace.
4. **Master Prompt Contract (`translator.ts`):**
   - Generates a structured engineering contract:
     - `ROLE` & `ARCHETYPE`
     - `GOAL`
     - `DETECTED WORKSPACE CONTEXT`
     - `SENIOR-DEV REQUIREMENTS & EDGE CASES` (from the matched playbook)
     - `CONSTRAINTS`
     - `DONE WHEN` (measurable acceptance criteria)
     - `VERIFY` (exact commands from the repo's scripts or sensible defaults)
     - `STOP RULES`

### 4.4 CLI & IDE Auto-Installer

- `slop-to-master serve` — Starts the MCP server over stdio.
- `slop-to-master init [--ide cursor|claude|vscode|antigravity|all] [--dir <path>]` — Safely merges MCP server config into existing JSON files without overwriting other servers, and writes a concise auto-trigger rule file.
- `slop-to-master preview "<prompt>" [--dir <path>]` — Runs the engine in the terminal and prints the clarity score, clarifying questions (if any), and generated Master Prompt Contract.
- `slop-to-master doctor [--dir <path>]` — Checks Node version, compiled server binary, and installed IDE configs.

### 4.5 Testing Strategy

- **Workspace scanner tests:** Node/TypeScript repo, empty greenfield folder, secret-file exclusion, and <500ms performance budget.
- **Engine tests:** Archetype classification, clarity scoring (sloppy vs. detailed prompts), question-gate filtering (skips already-answered questions), and Master Prompt assembly across all 6 archetypes.
- **Installer tests:** Non-destructive JSON merging (preserves pre-existing MCP servers) and idempotent rule creation across Cursor, Claude Code, VS Code, and Antigravity.
- **MCP integration smoke test:** Spawns the server and verifies `tools/list`, `prompts/list`, and `tools/call` (`translate_prompt`, `refine_with_answers`, `scan_project`, `list_playbooks`).
