import type { Archetype, DomainPlatform, Playbook } from "../types.js";

export const PRO_ARCHETYPES: ReadonlySet<Archetype> = new Set<Archetype>([
  "game",
  "video",
  "image",
  "ai_agent",
  "saas",
  "mobile",
  "security",
  "devops",
  "database",
  "automation",
  "chrome_ext",
  "desktop",
]);

export function isProArchetype(archetype: Archetype): boolean {
  return PRO_ARCHETYPES.has(archetype);
}

export const PLAYBOOKS: Record<Archetype, Playbook> = {
  game: {
    id: "game",
    title: "Game Development (3D / 2D / Physics / Assets)",
    role: "Principal Game Systems & Technical Art Architect",
    summary: "Turns rough game ideas into playable vertical slices with real 3D assets, verified controls/physics, lighting, VFX/audio, and strict visual QA.",
    seniorChecklist: [
      "Lock a playable Phase 1 Vertical Slice first (1 real hero vehicle/character, 1 cohesive biome, verified controls + physics loop) before multiplying content.",
      "HARD ANTI-PRIMITIVE & ANTI-BLOB-PYTHON RULE: NEVER hand-code 'photorealistic' hero vehicles, characters, creatures, or trees out of raw cubes, spheres, cylinders, or raw `bmesh`/Python vertex blobs (no Python `primitive_cube_add` / melted subdiv Lego cars and no stacked `Ball` snowman trees). Always source or generate real 3D assets first (`Roblox_Studio: generate_mesh` / `search_asset` + `insert_asset`, or `blender: generate_3d` / `search_assets`), and use Blender Python strictly for rigging, wheel separation, pivot alignment, UV/PBR cleanup, decimation, and export.",
      "HARD HONESTY GATE: If photorealistic asset libraries or 3D mesh generators are unavailable/disabled, STOP and tell the user clearly instead of secretly substituting primitive Parts or melted Python blobs and calling it 'photorealistic'.",
      "NO PHANTOM ASSETS: Never claim a Blender model is 'done' while it sits unimported on disk and a placeholder Part vehicle sits in the scene—either import & rig it or explicitly mark it as blocked.",
      "GROUND-CONTACT & SLOPE-SINK RULE (ZERO FLOATING PROPS): Every single placed prop (tree, rock, boulder, log, sign post) MUST be placed via a downward `workspace:Raycast` onto the ACTUAL final terrain/mesh surface at `(x, z)` AND sunk 15%–25% of its bounding-box height into the slope (tilting boulders/logs to the surface normal) so zero edges or roots ever float in mid-air.",
      "WORLD FRAMING & UI QA: Surround playable tracks with backdrop terrain/mountains/fog so the map never looks like a floating strip in a void; put `UIPadding` + safe margins on every `SurfaceGui`/sign so text never clips; disable debug constraint/attachment visuals in play mode.",
      "Specify exact movement & physics architecture with centralized tuning constants, then ACTUALLY TEST EVERY INPUT AXIS (`W`=forward, `S`=reverse/brake, `A`=turn LEFT, `D`=turn RIGHT) in playtest—never assume steering sign is right without testing!",
    ],
    defaultConstraints: [
      "NEVER pass off primitive boxes, cylinders, or stacked spheres as 'realistic' or 'photorealistic' visuals.",
      "Maintain smooth real-time performance (target 60 FPS) using baked PBR maps & normal maps on game-ready topology (<=10k–15k tris per MeshPart).",
      "Keep all physics/tuning constants (torque, suspension stiffness, damping, steering sign, pitch assist) centralized in a single config module.",
      "Do not claim 'Playtest Verified' based solely on '0 console errors'—you MUST verify controls, movement direction, and visual quality.",
    ],
    defaultDoneWhen: [
      "Every control axis is verified in live playtest: `A` turns LEFT, `D` turns RIGHT, `W` drives forward + nose-up wheelie pitch, `S` brakes/reverses + nose-down stoppie pitch.",
      "Hero vehicle and environment props use real imported/generated 3D meshes + PBR materials (not primitive cubes/ball-trees) with zero floating or sunken wheels.",
      "Close-up and wide screenshots confirm zero clipped signs/UI, cohesive terrain horizon (no floating void strip), and clean lighting.",
      "VFX and verified audio trigger accurately from real physics events (ground contact, RPM, impact) with zero runtime errors.",
    ],
    stopRules: [
      "STOP and ask the user if realistic 3D assets cannot be sourced/generated or uploaded (e.g., missing Open Cloud folder approval or disabled asset generators) instead of building ugly primitive placeholders.",
      "STOP and ask before multiplying to all maps/biomes or extra vehicles before the Phase 1 vertical slice looks genuinely good and drives accurately.",
      "STOP and ask if movement/control requirements contradict each other (e.g., 1D vs 3D steering).",
    ],
  },

  video: {
    id: "video",
    title: "Programmatic Video Generation & Motion Graphics (Pro)",
    role: "Principal Motion Graphics & Creative Coding Engineer",
    summary: "Turns rough video ideas into broadcast-grade code-driven videos (Remotion, FFmpeg, Manim, Canvas) with crisp pacing, easing, audio sync, and real rendered frame verification.",
    seniorChecklist: [
      "Lock exact video specs upfront: resolution (1920x1080 landscape, 1080x1920 vertical Reels/Shorts/TikTok, or 1080x1080), frame rate (30 or 60 FPS), and exact scene-by-scene timeline duration in seconds/frames.",
      "Use spring/cubic-bezier easing curves (e.g., Remotion `spring()`, cubic ease-out, staggered reveals) — NEVER robotic linear tweens or static PowerPoint slides.",
      "Enforce safe margins (at least 8%–10% padding, extra bottom/right safe zone on 9:16 vertical videos), bold high-contrast typography, and purposeful visual hierarchy so text never clips or overlaps.",
      "Synchronize audio/SFX/voiceover cues cleanly to scene transitions using normalized loudness and fade-in/fade-out envelopes (zero harsh audio pops).",
      "Render an actual `.mp4` (H.264 `yuv420p` for universal playback) AND extract keyframe stills (start, mid, climax, end) to visually inspect layout, contrast, and text legibility.",
    ],
    defaultConstraints: [
      "Keep all timing, colors, copy, and scene durations centralized in a typed config/storyboard object so edits take seconds.",
      "Ensure deterministic frame rendering (no `Math.random()` without a fixed seed and no unawaited async asset loads that cause blank frames).",
      "Encode outputs with `-pix_fmt yuv420p` and `+faststart` so videos play cleanly in browsers, Windows, macOS, Discord, and mobile.",
    ],
    defaultDoneWhen: [
      "The video compiles and renders cleanly to `.mp4` with zero dropped/blank frames or FFmpeg errors.",
      "Extracted preview frames confirm crisp typography, balanced composition, zero clipped text, and smooth visual transitions.",
      "Audio (if included) is synced to transitions with clean fades and zero clipping.",
    ],
    stopRules: [
      "Stop and ask if required source clips, logos, fonts, or voiceover files are missing from the workspace.",
      "Stop and ask before calling paid external video-generation APIs without explicit user confirmation.",
    ],
  },

  image: {
    id: "image",
    title: "Programmatic Image, Graphics & Generative Art (Pro)",
    role: "Principal Creative Technologist & Visual Systems Engineer",
    summary: "Builds crisp, high-DPI programmatic visuals (Satori/OG cards, Canvas/Sharp pipelines, SVG, GLSL shaders, or AI image generation scripts) with visual QA.",
    seniorChecklist: [
      "Lock exact canvas dimensions, aspect ratio, DPI/scale factor (`2x` retina where applicable), and output format (PNG, WebP, SVG, or JPEG).",
      "Design a deliberate visual system: cohesive color palette, real font loading (never unstyled system fallback fonts), clean padding/margins, and strong foreground/background contrast.",
      "For AI image-generation code (Gemini/Imagen/Flux/OpenAI): structure prompts cleanly with subject, composition, lighting, camera/lens, and negative constraints, handle retries/rate limits, and save outputs with metadata.",
      "For programmatic graphics (Canvas, Sharp, Satori, SVG, GLSL): support dynamic data inputs, auto-wrap/clamp long text cleanly, and handle missing images gracefully.",
      "Actually render/generate sample output image(s) and inspect them visually to verify zero clipped text, broken fonts, or muddy contrast.",
    ],
    defaultConstraints: [
      "Never hardcode API keys; read them from environment variables and provide a `.env.example`.",
      "Avoid low-res blurry raster upscaling or overlapping/truncated labels.",
      "Keep generation scripts reproducible and cleanly parameterized via CLI flags or config.",
    ],
    defaultDoneWhen: [
      "Output image(s) generate cleanly at the exact target dimensions and format with zero runtime errors.",
      "Visual inspection of generated output confirms crisp typography, clean layout, and accurate styling.",
    ],
    stopRules: [
      "Stop and ask before triggering paid batch image generations (>5 images) or changing brand colors/logos.",
    ],
  },

  ai_agent: {
    id: "ai_agent",
    title: "AI Apps, Agents, Tool Calling & RAG (Pro)",
    role: "Staff AI Systems & LLM Infrastructure Engineer",
    summary: "Architects reliable, production-grade AI apps, MCP servers, RAG pipelines, and tool-calling agents with structured outputs, retries, and prompt-injection defenses.",
    seniorChecklist: [
      "Use the current official SDK (`@google/genai`, `openai`, `@anthropic-ai/sdk`, or `@modelcontextprotocol/sdk`) — never deprecated legacy SDKs or raw fragile HTTP hacks.",
      "Enforce strict structured outputs (Zod/JSON Schema) for data extraction or tool calls, and stream responses cleanly for interactive chat UX.",
      "Implement resilient error handling: exponential backoff on 429/5xx, explicit timeouts, token/context budgets, and graceful user-facing fallbacks.",
      "Apply AI security hygiene: load API keys strictly from env vars (never client-side bundles!), validate all tool arguments, delimit untrusted external text, and cap input lengths.",
      "Include an automated smoke/unit test (mocking provider calls for CI + optional live eval script) proving schema parsing and tool execution work.",
    ],
    defaultConstraints: [
      "Never expose secret LLM API keys in frontend/browser code or commit `.env` files.",
      "Do not swallow model errors silently or leave infinite tool-call loops uncapped (always set `maxSteps` / `maxIterations`).",
      "Keep system prompts and tool schemas modular and versionable.",
    ],
    defaultDoneWhen: [
      "The AI pipeline/agent runs end-to-end with validated structured outputs or streaming responses.",
      "Retry, timeout, and max-step guardrails are tested and passing.",
      "Typecheck, build, and automated tests pass with zero leaked secrets.",
    ],
    stopRules: [
      "Stop and ask before running expensive batch LLM evaluations or deploying paid cloud infrastructure.",
    ],
  },

  saas: {
    id: "saas",
    title: "Full-Stack SaaS, Auth & Payments (Pro)",
    role: "Principal Full-Stack SaaS & Security Architect",
    summary: "Delivers secure, revenue-ready SaaS features (auth, RBAC, Stripe/Polar/Lemon Squeezy billing, verified webhooks, and database schemas) without common security holes.",
    seniorChecklist: [
      "Enforce server-side authorization on EVERY route and mutation (never trust client-sent user IDs, roles, or prices).",
      "For billing/subscriptions (Stripe, Polar.sh, Lemon Squeezy): verify webhook cryptographic signatures on raw request bodies, make webhook handlers idempotent, and sync entitlement state cleanly on checkout/cancel/refund events.",
      "Design clean relational schemas with proper indexes, foreign keys, migrations, and safe error handling for unique constraint violations.",
      "Implement complete UX states: onboarding, loading skeletons, inline form validation, upgrade/paywall flows, and clear billing portal links.",
      "Add automated tests covering auth guards, unauthorized access (401/403), webhook signature verification, and core happy paths.",
    ],
    defaultConstraints: [
      "Never trust client-supplied prices, subscription tiers, or role flags — compute and verify everything server-side.",
      "Never commit API keys, webhook secrets, or database URLs; validate required env vars at startup.",
      "Do not run destructive database migrations without explicit user confirmation.",
    ],
    defaultDoneWhen: [
      "Auth, protected routes, and payment/webhook flows work end-to-end with verified server-side security checks.",
      "Typecheck, build, and automated security/API tests pass.",
    ],
    stopRules: [
      "Stop and ask before altering production database schemas destructively or switching auth/billing providers.",
    ],
  },

  mobile: {
    id: "mobile",
    title: "Mobile Apps — iOS, Android & PWA (Pro)",
    role: "Staff Mobile Product Engineer",
    summary: "Builds smooth, thumb-friendly mobile apps (React Native / Expo, Flutter, SwiftUI, or PWA) with proper safe areas, keyboard handling, offline resilience, and native feel.",
    seniorChecklist: [
      "Respect device ergonomics: `SafeAreaView` / notch & home-indicator insets, `KeyboardAvoidingView` on every form screen, and comfortable touch targets (`>= 44x44 pt`).",
      "Use virtualized lists (`FlatList` / `FlashList` / `ListView.builder`) for scrollable feeds and keep animations at 60 FPS on the UI thread.",
      "Handle mobile realities gracefully: offline/poor network states, pull-to-refresh, optimistic updates, permission denials (camera/location/notifications), and deep links.",
      "Organize navigation cleanly (tabs + stack modals) with consistent typography, spacing, and dark/light theme support.",
      "Verify build/typecheck and test layouts on both compact phone widths (`375px`) and large screens.",
    ],
    defaultConstraints: [
      "Never hardcode screen pixel dimensions that break on smaller phones or landscape mode.",
      "Store sensitive auth tokens in secure native storage (`SecureStore` / Keychain / Keystore) — never plain unencrypted `AsyncStorage`.",
      "Keep native dependencies lean and Expo/store-compatible.",
    ],
    defaultDoneWhen: [
      "App builds and runs cleanly with zero layout clipping, keyboard overlap, or unhandled permission crashes.",
      "Core navigation, offline/loading states, and automated checks pass.",
    ],
    stopRules: [
      "Stop and ask before ejecting from Expo managed workflow or adding paid native SDKs.",
    ],
  },

  security: {
    id: "security",
    title: "Security Audit, Backend Hardening & Defense (Pro)",
    role: "Principal Application Security Engineer",
    summary: "Finds and patches real vulnerabilities (OWASP Top 10, IDOR, SQLi, XSS, SSRF, secrets leaks, weak auth, CVE dependencies) with regression tests.",
    seniorChecklist: [
      "Threat-model every trust boundary first: auth/session validation, object-level ownership checks (prevent IDOR), input validation, and file/path handling.",
      "Eliminate injection & traversal classes: parameterized queries only (zero string-interpolated SQL), strict HTML escaping/CSP, realpath/allowlist checks for file paths, and symlink/null-byte refusal.",
      "Harden HTTP & backend headers: strict CORS allowlist (never `*` with credentials), `HttpOnly` + `Secure` + `SameSite` cookies, rate limiting on auth/write routes, and generic error responses (no stack traces).",
      "Audit dependencies (`npm audit` / `pip-audit`) and scan for accidentally committed secrets, hardcoded tokens, or overly broad permissions.",
      "Write automated security regression tests proving unauthorized users, malformed payloads, and traversal attempts are cleanly rejected (400/401/403).",
    ],
    defaultConstraints: [
      "Never weaken security checks, bypass auth, or disable lint/TLS verification to make a test pass.",
      "Never log passwords, tokens, session cookies, or raw PII.",
      "Preserve legitimate user flows while closing every identified attack vector.",
    ],
    defaultDoneWhen: [
      "All identified high/critical vulnerabilities and dependency CVEs are patched with zero regressions.",
      "Security regression tests prove unauthorized/malicious inputs are rejected cleanly.",
      "Build, typecheck, and `npm audit` (or equivalent) pass cleanly.",
    ],
    stopRules: [
      "Stop and ask before rotating production secrets, changing live auth providers, or breaking public API contracts.",
    ],
  },

  devops: {
    id: "devops",
    title: "DevOps, Docker, CI/CD & Cloud Deployment (Pro)",
    role: "Staff Platform & DevOps Engineer",
    summary: "Builds reproducible multi-stage Dockerfiles, fast CI/CD pipelines, healthchecks, and zero-downtime cloud deploys without leaked secrets.",
    seniorChecklist: [
      "Use lean multi-stage Docker builds pinned to specific base image tags, running as a non-root user with a clean `.dockerignore` and `HEALTHCHECK`.",
      "Design fast CI/CD pipelines (GitHub Actions / GitLab CI) with dependency caching, parallel typecheck/lint/test/audit gates, and explicit least-privilege `permissions:`.",
      "Externalize all environment config and secrets via runtime env vars / secret managers (never baked into Docker layers or git).",
      "Include graceful shutdown handling (`SIGTERM`/`SIGINT`), structured logging, and a clear rollback/recovery path.",
      "Validate configs locally (`docker build`, YAML/syntax validation, dry-run checks) before reporting done.",
    ],
    defaultConstraints: [
      "Never hardcode credentials, SSH keys, or `.env` files inside Dockerfiles or CI workflows.",
      "Pin major/minor tool versions to prevent surprise CI breakages.",
      "Keep images and pipelines fast and minimal (YAGNI).",
    ],
    defaultDoneWhen: [
      "Container builds cleanly and starts as non-root with a passing healthcheck (or CI workflow syntax & test gates pass).",
      "Zero secrets are baked into layers or committed to version control.",
    ],
    stopRules: [
      "Stop and ask before provisioning paid cloud infrastructure, modifying live production DNS/SSL, or deleting stateful volumes.",
    ],
  },

  database: {
    id: "database",
    title: "Database Architecture, Migrations & Performance (Pro)",
    role: "Principal Database & Data Systems Engineer",
    summary: "Designs clean schemas, safe zero-downtime migrations, Row-Level Security (RLS), optimal indexes, and eliminates N+1 query bottlenecks.",
    seniorChecklist: [
      "Model clear entities with proper primary keys, foreign keys, `NOT NULL` constraints, timestamps, and explicit cascade/restrict rules.",
      "Add targeted single and composite indexes matching actual read/filter/sort patterns (avoid over-indexing write-heavy tables).",
      "Eliminate N+1 queries using joins, eager loading, or batched lookups, and wrap multi-step writes in atomic transactions.",
      "For multi-tenant / Supabase / Postgres apps: enforce Row-Level Security (RLS) policies and least-privilege DB roles.",
      "Write reversible, idempotent migrations and seed/verification scripts tested against a clean database.",
    ],
    defaultConstraints: [
      "Never run destructive migrations (`DROP TABLE`, `DROP COLUMN`, data-loss type changes) without an explicit backup/expand-contract plan.",
      "Use parameterized queries / typed ORM builders only — zero raw string concatenation.",
    ],
    defaultDoneWhen: [
      "Schema, migrations, indexes, and queries apply cleanly and pass automated data/integration tests.",
      "Zero N+1 patterns or unprotected multi-tenant data leaks remain.",
    ],
    stopRules: [
      "Stop and ask before running destructive migrations against an existing database with live data.",
    ],
  },

  automation: {
    id: "automation",
    title: "Data Pipelines, ETL & Browser Automation (Pro)",
    role: "Staff Automation & Data Pipeline Engineer",
    summary: "Builds resilient, idempotent automation scripts, Playwright workflows, and ETL data pipelines with rate limits, retries, and structured output validation.",
    seniorChecklist: [
      "Design every pipeline step to be idempotent and resumable (deduplicate records, checkpoint progress, and avoid corrupting partial outputs).",
      "Use resilient selectors (`data-testid`, ARIA roles, semantic queries — never brittle deep CSS/XPath chains) and explicit waits (never arbitrary `sleep` loops).",
      "Handle transient failures cleanly: bounded retries with exponential backoff, rate limiting, timeouts, and structured error logs.",
      "Validate extracted/transformed records against a strict schema (Zod/Pydantic) before exporting to CSV, JSON, Sheets, or a database.",
      "Test on a small sample batch first and verify the exact output schema and record counts.",
    ],
    defaultConstraints: [
      "Respect site access controls, terms, and rate limits — never attempt to bypass CAPTCHAs, auth walls, or security controls.",
      "Never hardcode credentials or cookies in scripts; load them securely from environment variables.",
    ],
    defaultDoneWhen: [
      "The automation/pipeline runs cleanly end-to-end on sample data with validated, deduplicated output and zero unhandled errors.",
    ],
    stopRules: [
      "Stop and ask if a target site requires authentication, hits a CAPTCHA/anti-bot gate, or needs paid API access.",
    ],
  },

  greenfield: {
    id: "greenfield",
    title: "Greenfield Project / New App",
    role: "Senior Full-Stack Architect",
    summary: "Turns a rough app idea into a clean, runnable vertical slice with sensible stack defaults, structure, and real end-to-end verification.",
    seniorChecklist: [
      "Choose a minimal, proven tech stack with fast local dev startup and zero unnecessary boilerplate.",
      "Establish a clean folder structure separating UI/entry points, backend API routes/controllers, core business logic, and persistent data/storage.",
      "REAL FULL-STACK FUNCTIONALITY (UNLESS STATIC MOCKUP REQUESTED): For any website with interactive flows (orders, reservations, bookings, carts, contact forms, signups, accounts, or CRUD), build a real backend API (e.g. Express/Hono/Fastify or Next.js Route Handlers) backed by real persistent storage (e.g. SQLite or Postgres) with server-side validation—NEVER fake submissions with client-side `Math.random()` IDs or hardcoded arrays that reset on reload.",
      "Implement the core end-to-end user flow first (vertical slice) with realistic domain data (no 'Lorem ipsum' or broken stubs) and seeded database records.",
      "Include essential states: initial/empty state, loading state, inline validation, and clear error feedback.",
      "Add a README with exact install, dev/server startup, database seed, and test commands so the project runs cleanly from scratch.",
    ],
    defaultConstraints: [
      "Avoid over-engineering (YAGNI) — build only what serves the core user goal.",
      "Do not hardcode API keys or secrets; use environment variables with a safe `.env.example` if needed.",
      "Never claim a UI works without actually rendering/checking it or running automated verification.",
    ],
    defaultDoneWhen: [
      "The project installs and builds cleanly with zero TypeScript/syntax errors.",
      "The primary user flow works end-to-end without console or runtime crashes, and interactive submissions (forms, orders, bookings, CRUD) actually persist in the backend/database across reloads (unless static mockup was explicitly requested).",
      "Automated tests and/or live runtime verification (including API write → read round-trip) pass with concrete observed output.",
    ],
    stopRules: [
      "Stop and ask before adding paid third-party services, cloud infrastructure, or authentication providers not requested.",
      "Stop and ask if the user's goal conflicts with the chosen platform or runtime.",
    ],
  },

  feature: {
    id: "feature",
    title: "New Feature in Existing Codebase",
    role: "Senior Product Engineer",
    summary: "Integrates a new capability cleanly into an existing repo while matching local patterns and handling edge cases.",
    seniorChecklist: [
      "Inspect existing files, routing, state management, and naming conventions before creating new files.",
      "Reuse existing UI components, utilities, schemas, and API helpers instead of duplicating logic.",
      "Handle all edge cases: empty inputs, loading/pending states, network/runtime errors, and invalid data.",
      "Ensure type safety across boundaries (props, API payloads, database/storage models).",
      "Add focused unit or integration tests covering the happy path and key failure cases.",
    ],
    defaultConstraints: [
      "Follow the repository's existing tech stack, styling system, and code conventions.",
      "Do not modify unrelated modules or break existing routes, types, or tests.",
      "Keep changes modular and easy to review.",
    ],
    defaultDoneWhen: [
      "The new feature is wired into the existing app and works end-to-end.",
      "Typecheck, lint, build, and existing tests continue to pass alongside new tests.",
      "All edge cases (empty, loading, error) behave gracefully.",
    ],
    stopRules: [
      "Stop and ask before introducing new major dependencies or changing database schemas in a destructive way.",
      "Stop and ask if an existing feature must be removed or altered in a breaking way.",
    ],
  },

  ui: {
    id: "ui",
    title: "UI Component / Page / Styling",
    role: "Senior Design Engineer",
    summary: "Elevates casual UI requests into responsive, accessible, polished interfaces with complete interaction states.",
    seniorChecklist: [
      "Inspect existing theme tokens, CSS/Tailwind setup, fonts, and component library before writing styles.",
      "Design for responsive layouts across desktop and mobile viewports (zero horizontal overflow or clipped text).",
      "Implement all interactive states: hover, focus-visible, active, disabled, loading, empty, and error.",
      "Ensure accessibility: semantic HTML, proper labels/ARIA attributes, keyboard navigation, and readable contrast.",
      "Use clean visual hierarchy, consistent spacing, and purposeful typography—avoid generic unstyled boilerplate.",
    ],
    defaultConstraints: [
      "Match the project's existing design system and styling framework (e.g., Tailwind, CSS Modules, shadcn/ui).",
      "Avoid layout shifts, clipped labels, broken images, or hardcoded pixel widths that break on small screens.",
      "Keep components composable and cleanly typed.",
    ],
    defaultDoneWhen: [
      "The UI renders cleanly on both desktop and mobile viewports with zero clipped text or overflow.",
      "All interactive controls work via mouse and keyboard with visible focus/feedback states.",
      "Build, typecheck, and visual/browser inspection pass with zero console or styling errors.",
    ],
    stopRules: [
      "Stop and ask before replacing the app's global theme, font system, or CSS framework.",
      "Stop and ask if a required backend endpoint or data field does not exist yet.",
    ],
  },

  bugfix: {
    id: "bugfix",
    title: "Bug Fix / Debugging",
    role: "Principal Debugging Engineer",
    summary: "Applies root-cause diagnosis, minimal targeted fixes, and regression tests instead of band-aid patches.",
    seniorChecklist: [
      "Locate the exact source files, logs, stack traces, or failing tests before proposing any edit.",
      "Reproduce the failure (or trace the exact failing code path) to confirm the true root cause.",
      "Apply the smallest clean fix at the root cause rather than silencing errors or adding brittle workarounds.",
      "Check adjacent call sites for the same bug pattern.",
      "Add a regression test that would fail before the fix and passes after the fix.",
    ],
    defaultConstraints: [
      "Do not suppress errors with empty catch blocks, `any` casts, or disabled lint rules.",
      "Do not refactor unrelated code while fixing the bug.",
      "Preserve public APIs and existing passing behavior.",
    ],
    defaultDoneWhen: [
      "Root cause is clearly identified and explained.",
      "The original bug is fixed and verified via reproduction or automated regression test.",
      "Full test suite and build pass with no new regressions.",
    ],
    stopRules: [
      "Stop and ask if the bug cannot be reproduced and requires user steps, logs, or environment details.",
      "Stop and ask if fixing the root cause requires a breaking contract or schema change.",
    ],
  },

  api: {
    id: "api",
    title: "API / Backend / Data Layer",
    role: "Senior Backend Engineer",
    summary: "Specifies request/response contracts, validation, error codes, security, and persistence cleanly.",
    seniorChecklist: [
      "Inspect existing routes, controllers, middleware, auth guards, and database models first.",
      "Define strict input validation (schema validation, types, bounds) and clear HTTP status codes.",
      "Return consistent, structured error responses without leaking stack traces or internal secrets.",
      "Handle edge cases: missing records (404), invalid payloads (400), unauthorized access (401/403), and conflicts (409).",
      "Write tests covering valid requests, invalid inputs, and error paths.",
    ],
    defaultConstraints: [
      "Never trust client input; validate and sanitize all parameters and payloads.",
      "Never hardcode credentials, tokens, or connection strings.",
      "Keep database queries safe from injection and avoid N+1 patterns.",
    ],
    defaultDoneWhen: [
      "Endpoint/service matches the defined contract and handles both valid and invalid inputs cleanly.",
      "Build, typecheck, and automated API/unit tests pass.",
    ],
    stopRules: [
      "Stop and ask before running destructive database migrations or altering production auth rules.",
      "Stop and ask if external third-party API credentials are required.",
    ],
  },

  refactor: {
    id: "refactor",
    title: "Refactor / Cleanup / Performance",
    role: "Staff Software Engineer",
    summary: "Improves code structure, readability, or performance safely while preserving exact external behavior.",
    seniorChecklist: [
      "Run existing tests/build BEFORE editing to establish a verified baseline.",
      "Map all callers and dependents of the target code before moving or renaming symbols.",
      "Refactor in small, cohesive steps—extract clear abstractions without over-abstracting.",
      "Remove dead code and duplication while keeping public interfaces stable unless explicitly changed.",
      "Re-run the full test suite and build after refactoring to prove zero behavioral regressions.",
    ],
    defaultConstraints: [
      "Preserve external behavior, exports, and API contracts unless explicitly asked to change them.",
      "Do not mix unrelated feature additions into a refactor.",
      "Keep changes focused on the agreed target area.",
    ],
    defaultDoneWhen: [
      "Target code is measurably cleaner, simpler, or faster.",
      "All baseline tests, lint, and typecheck pass with zero regressions.",
    ],
    stopRules: [
      "Stop and ask if tests are missing for critical logic and behavior changes are risky.",
      "Stop and ask before renaming public exports or changing file paths imported by external consumers.",
    ],
  },

  chrome_ext: {
    id: "chrome_ext",
    title: "Browser Extension — Manifest V3 (Pro)",
    role: "Staff Browser Extension Architect",
    summary: "Builds Manifest V3 Chrome/Firefox extensions with minimal host permissions, resilient service workers, strict CSP, and clean popup/content messaging.",
    seniorChecklist: [
      "Use Manifest V3 (`manifest_version: 3`) with the minimum required `permissions` and `host_permissions` (prefer `activeTab` over `<all_urls>`).",
      "Keep the background service worker stateless—persist state in `chrome.storage.local` / `chrome.storage.sync` instead of global in-memory variables that reset on sleep.",
      "Validate all messages passed between content scripts, popup/options UI, and the background worker; never inject unsanitized HTML into host pages.",
      "Handle content-script edge cases cleanly (SPA navigation, missing DOM selectors, restricted `chrome://` pages).",
      "Build and test loading the unpacked extension and verifying popup, storage, and message passing.",
    ],
    defaultConstraints: [
      "Never use Manifest V2, `eval()`, remote hosted JS, or `<all_urls>` unless strictly required and approved.",
      "Never hardcode secrets or API keys inside extension bundles (anyone can inspect `.crx` files).",
    ],
    defaultDoneWhen: [
      "Extension builds cleanly with valid `manifest.json` (MV3), icons, and zero CSP violations.",
      "Core popup, storage persistence, and messaging flows work across page reloads.",
    ],
    stopRules: [
      "Stop and ask before requesting broad host permissions (`<all_urls>`) or collecting user browsing data.",
    ],
  },

  desktop: {
    id: "desktop",
    title: "Desktop App — Electron / Tauri (Pro)",
    role: "Principal Desktop Systems Engineer",
    summary: "Architects secure desktop apps with strict IPC boundaries, native OS integration, local SQLite/file persistence, and clean build packaging.",
    seniorChecklist: [
      "Enforce strict process isolation: `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true` (Electron) or scoped Tauri capabilities—never expose raw Node/fs/shell to renderer pages.",
      "Define a minimal, typed preload IPC bridge (`ipcMain.handle` / `contextBridge`) validating every argument from the renderer.",
      "Persist user data cleanly in the OS app-data directory (`app.getPath('userData')`) using SQLite or atomic JSON writes.",
      "Handle window lifecycle, unsaved changes, single-instance locks, and graceful shutdown cleanly.",
      "Verify typecheck, build, and automated IPC/unit tests.",
    ],
    defaultConstraints: [
      "Never enable `nodeIntegration: true` or disable `webSecurity`.",
      "Never load untrusted remote URLs inside privileged renderer windows.",
    ],
    defaultDoneWhen: [
      "Desktop app builds and launches cleanly with typed IPC, persistent local storage, and zero security-flag warnings.",
    ],
    stopRules: [
      "Stop and ask before adding auto-updaters, system-wide hooks, or native binary dependencies.",
    ],
  },

  cli_tool: {
    id: "cli_tool",
    title: "CLI / Developer Tool",
    role: "Staff Developer Tools Engineer",
    summary: "Builds fast, composable command-line tools with clean flags, `--json` output, proper exit codes, and automated CLI tests.",
    seniorChecklist: [
      "Support standard CLI conventions: `--help`, `--version`, `--json` (for scripting), and clear subcommands with helpful usage errors.",
      "Separate streams cleanly: structured results on `stdout`, diagnostics/errors on `stderr`, and semantic exit codes (`0` success, `1` runtime error, `2` usage/validation error).",
      "Support piping via `stdin` when appropriate and validate all file paths and flags safely.",
      "Keep startup fast with minimal dependencies and zero noisy debug logs.",
      "Write automated CLI tests invoking the compiled binary/entrypoint and asserting exit codes + stdout/stderr.",
    ],
    defaultConstraints: [
      "Never write interactive prompts that hang CI pipelines without a `--yes` / `--no-interactive` fallback.",
      "Never swallow errors or exit `0` when a command failed.",
    ],
    defaultDoneWhen: [
      "CLI builds cleanly, `--help` works, and automated tests verify both success and error exit codes.",
    ],
    stopRules: [
      "Stop and ask before modifying user global configs outside the specified target flags.",
    ],
  },
};

export function getPlatformArchitectureSpecs(platform: DomainPlatform): string[] {
  if (platform === "roblox_blender" || platform === "roblox") {
    return [
      "**Engine & Language:** Roblox Studio with modular **Luau** (`ReplicatedStorage/Config`, `ServerScriptService/VehicleServer`, `StarterPlayerScripts/VehicleController`, `StarterPlayerScripts/CameraAndVFX`). Always call `list_roblox_skills` and `get_best_practices` first so you use modern APIs (`AudioPlayer`/`Wire`/`AudioEmitter`, `Terrain:SetMaterialSlot`, etc.).",
      "**REAL 3D Assets Only (NO Primitive Shapes or Melted Python Blobs):** For realistic/photorealistic hero vehicles, characters, or trees, NEVER hand-code the hero body from raw `primitive_cube_add` / `bmesh` blobs or stacked Roblox `Ball` parts! Use `generate_mesh` / `search_asset` + `insert_asset` in Studio, or `generate_3d` / `search_assets` in Blender. Use Blender Python strictly for wheel separation, rigging, pivot alignment, UV/PBR baking, decimation (<=15k tris/MeshPart), and `.glb`/`.fbx` export—and ACTUALLY IMPORT the asset into Studio before calling it done!",
      "**Outward Face Normals (No Inside-Out Meshes):** Before exporting any mesh from Blender (or after any boolean/mirror/negative-scale transform), ALWAYS apply scale (`Ctrl+A`) and run `bmesh.ops.recalc_face_normals(bm, faces=bm.faces)` / `normals_make_consistent(inside=False)` so every face points outward and renders solidly in Roblox WITHOUT needing `MeshPart.DoubleSided = true`.",
      "**Zero-Floating Prop Grounding:** Raycast straight down onto the final terrain/mesh for every rock, tree, log, and sign post, and sink the base 15%–25% into the slope (aligning rocks/logs to surface normal) so nothing floats on steep hills.",
      "**Photorealistic Rendering & Horizon Framing:** Configure `Atmosphere` (`Density = 0.3–0.4`, `StartDistance = 250`, matching `Decay`), `Sky`, `Clouds`, `SunRaysEffect`, `BloomEffect` (`Threshold >= 1.0`, `Intensity <= 0.3`), `ColorCorrectionEffect`, and PBR `SurfaceAppearance` / `MaterialVariant` terrain textures at golden-hour `ClockTime` (`6:30–7:30` or `16:30–17:30`, never flat noon). Always build wide surrounding hills/ocean/cliffs + atmospheric haze so the playable map NEVER looks like flat colored bricks floating in an empty blue void. Note: `Lighting.Technology`/`LightingStyle = Realistic` may require Studio Properties confirmation.",
      "**Game Feel, Juice & Climax Loop:** Every core player action needs layered sensory feedback: spring-driven camera recoil/shake (`CameraShaker`), 30–70ms visual hitstop + 1-frame target flash on strong hits, tapered `Beam`/particle trails, semitone-escalating combo pitch (`PlaybackSpeed = 2^(semitones/12)`), and an unmistakable Boss/Final-Target climax (anticipation swell + micro slow-mo + shatter burst). Onboard players within 30 seconds of spawning.",
      "**Vehicle Physics & Verified Steering Math:** Build a constraint-based chassis (`CylindricalConstraint` + `SpringConstraint` + `HingeConstraint` wheels + `CustomPhysicalProperties`), assign driver `NetworkOwnership`, and **verify exact coordinate-frame signs**: in Roblox right-handed coordinates (`-Z` forward, `+Y` up, `+X` right), pressing **`A` (left)** MUST produce positive yaw / counter-clockwise steering turn to the left, and **`D` (right)** MUST turn right! Hide all constraint/attachment debug visuals (`Visible = false`).",
      "**UI / Sign Polish, Tire VFX & Verified Audio:** Replace flat colored-brick signs with framed 3D displays using `PixelsPerStud` + `UIAspectRatioConstraint` + `UIPadding` (never Z-fighting or clipped text). Style HUDs with `UICorner`, `UIStroke`, `UIGradient`, `CanvasGroup` group fades, and `TweenService` (`Quart`/`Back` easing). Drive particle bursts from real physics/hit events, and use verified Creator Store `Audio` asset IDs (never guess random IDs).",
    ];
  }

  if (platform === "blender") {
    return [
      "**Asset Sourcing First (No Melted Python Primitives):** Check `get_addon_status` first. For complex photorealistic subjects (cars, characters, creatures, intricate weapons/props), prefer `generate_3d` or `search_assets` when enabled; if those are off or time out and you must model via Python, STOP at the Honesty Gate and tell the user upfront what procedural Python can realistically achieve instead of promising 1:1 photorealism.",
      "**Separate-Panel Hard-Surface Topology & Blueprint Silhouette Gate (Vehicles / Hero Props):** Never loft a whole car or hero prop as one continuous spline + uncreased Subsurf shell (causes wavy/melted reflections). Build separate panels (hood, fenders, doors, roof, rear quarters, splitter, diffuser) with crisp `Edge Crease` / `Bevel` + `Weighted Normal` seams and true wheel-arch cutouts, and visually verify the bare shell against front/side/top/3-4 reference views BEFORE building interiors or engine bays.",
      "**Spatial Layout Lock & 1-to-1 Reference Fidelity:** Before modeling from a photo/reference, write out a verified spatial coordinate map locking exact zone placement (kitchen vs. shower vs. outdoor couch), exact stair topology (straight vs. L-turn vs. 180° U-turn half-landing), solid concrete vs. glass railing boundaries, and exact prop inventory (never invent unrequested props or drop key furniture).",
      "**Explicit Facing-Direction Math & World-Space Bounding-Box Collision Audit:** Define ONE explicit local forward axis (`+Y`) for every furniture/prop helper and compute inward facing angles with `math.atan2` so zero chairs face backwards away from tables/fire-pits and zero counters face walls. Run a Python world-space `bound_box` overlap check to guarantee zero railings slicing through furniture, zero loungers clipping into water/deck edges, zero backrests poking through seats (hinge at the pivot edge), and zero detached/missing legs.",
      "**Clean Topology, Outward Normals & Grounding:** Build with real-world metric dimensions, applied transforms (`Ctrl+A`), consistent outward face normals (`recalc_face_normals` / `normals_make_consistent(inside=False)` so no faces are inside-out in game engines), smooth shading with weighted normals / bevels (no jagged segmented arches or floating flat glass planes), and rest every object cleanly on `Z = 0` (or exact terrace height) with zero floating parts.",
      "**Real PBR Materials, Denoised Glass & Studio Lighting:** Use Principled BSDF with procedural/image micro-detail (bump/normal/roughness variation — never flat plastic colors), denoised automotive/architectural glass (`Light Path -> Is Shadow Ray` + `Transparent BSDF` + `OpenImageDenoise` so windshields never look speckled/grainy), recessed headlight/intake housings, and a proper 3-point or HDRI/Nishita lighting setup with viewport empties/lights hidden.",
      "**Mandatory Multi-Angle + Close-Up Zone Visual QA:** Render and inspect BOTH `look(mode='angles', shading='rendered')` (front, side, back, 3/4) AND close-up `look` crops of every functional zone (seating/dining groups, pool edge/loungers, staircase, kitchen/counters, balcony corners) to catch backwards props, slicing fences, or broken joints before reporting done.",
    ];
  }

  if (platform === "unity" || platform === "godot" || platform === "web_3d") {
    return [
      "**3D Rendering & Performance:** Use real PBR materials/assets (never primitive placeholders labeled 'photorealistic'), baked/cascaded shadows, LODs, and instancing to maintain 60 FPS.",
      "**Physics & Input Verification:** Separate fixed-timestep physics from rendering and verify every input axis (`W/A/S/D`) matches expected world direction.",
    ];
  }

  if (platform === "remotion" || platform === "ffmpeg" || platform === "manim") {
    return [
      `**Video Pipeline (${platform.toUpperCase()}):** Separate storyboard/timing data (` + "`scenes.ts`" + ` / ` + "`config.py`" + `) from visual components, use spring/bezier easing curves, and output broadcast-safe H.264 (` + "`-pix_fmt yuv420p -movflags +faststart`" + `).`,
      "**Deterministic Rendering & Frame QA:** Seed all procedural randomness, preload fonts/media before frame 0, render the final `.mp4`, and extract 3–4 still frames (intro, middle, climax, outro) to inspect visually for clipped text or alignment bugs.",
    ];
  }

  if (platform === "image_gen") {
    return [
      "**Image Pipeline:** Load crisp custom fonts explicitly (no fallback serif/Arial), use `2x` pixel ratio for sharp text/edges, clamp/wrap dynamic text safely, and inspect the generated PNG/SVG output visually.",
    ];
  }

  if (platform === "ai_sdk") {
    return [
      "**AI SDK & Agent Architecture:** Use current official SDKs with Zod/JSON Schema structured outputs, `maxSteps` loop guards, exponential backoff on 429/5xx, server-side-only API keys, and delimited untrusted inputs.",
    ];
  }

  if (platform === "saas_stack") {
    return [
      "**SaaS Security & Billing Pipeline:** Verify payment webhooks on raw request bodies using HMAC/provider SDKs, enforce idempotency keys, check session + ownership on every server action/API route, and never trust client-supplied prices or roles.",
    ];
  }

  if (platform === "mobile_app") {
    return [
      "**Mobile Ergonomics & Security:** Wrap screens in SafeArea + KeyboardAvoidingView, enforce >=44pt tap targets, use virtualized lists, and store auth tokens in SecureStore/Keychain (never plain AsyncStorage).",
    ];
  }

  if (platform === "security_hardening") {
    return [
      "**Defense-in-Depth Backend Security:** Enforce server-side auth + object ownership (anti-IDOR), parameterized queries, strict CORS/CSP/cookie flags, rate limiting, realpath/symlink path guards, and 0 high/critical CVEs (`npm audit`).",
    ];
  }

  if (platform === "devops_cloud") {
    return [
      "**Container & CI/CD Hygiene:** Multi-stage non-root Dockerfiles with `.dockerignore` + `HEALTHCHECK`, least-privilege GitHub Actions workflows, runtime-only secrets, and graceful `SIGTERM` shutdown.",
    ];
  }

  if (platform === "database_layer") {
    return [
      "**Data Integrity & Performance:** Typed migrations, foreign keys + composite indexes for real query patterns, atomic transactions, RLS policies where applicable, and zero N+1 queries.",
    ];
  }

  if (platform === "automation_etl") {
    return [
      "**Resilient Automation Pipeline:** Idempotent checkpoints, semantic selectors + explicit waits, exponential backoff with rate limits, and Zod/Pydantic output validation.",
    ];
  }

  if (platform === "chrome_ext") {
    return [
      "**Manifest V3 Extension Architecture:** Stateless service worker backed by `chrome.storage`, minimal `activeTab` permissions, strict CSP (zero `eval`/remote scripts), and typed `runtime.sendMessage` contracts.",
    ];
  }

  if (platform === "desktop_app") {
    return [
      "**Desktop Security & Persistence:** `contextIsolation: true` + `nodeIntegration: false`, typed preload IPC bridge with input validation, and OS userData SQLite/atomic file storage.",
    ];
  }

  if (platform === "cli") {
    return [
      "**Unix-Clean CLI Design:** `--help`, `--version`, `--json`, `stdout` for data vs `stderr` for errors, deterministic exit codes (`0`/`1`/`2`), and non-interactive CI safety.",
    ];
  }

  if (platform === "web") {
    return [
      "**Real Backend + Persistent Database (No Fake Static Demos):** Unless the user explicitly asked for a static UI mockup, wire every interactive feature (catalog/menu, cart/orders, bookings/reservations, contact/waitlist forms, accounts, CRUD) to real backend API endpoints (`GET`/`POST`/`PATCH`/`DELETE`) backed by persistent storage (e.g. SQLite with `better-sqlite3` or `node:sqlite`, or Postgres/Prisma/Drizzle) with automatic schema initialization and seed data.",
      "**Zero Fake Confirmations or Discarded Submissions:** NEVER fabricate order/booking confirmation numbers with client-side `Math.random()` or fake `setTimeout('Success!')` handlers. Validate inputs server-side, store the record in the database, update inventory/availability if applicable, and return the real server-generated record ID.",
      "**End-to-End Persistence & Admin/Lookup Verification:** Provide a clean way to view/verify saved records (e.g. an order lookup endpoint or lightweight `/admin` view) and verify with a real write → reload → read check before reporting done.",
      "**Honest Third-Party Integrations:** For real payments (Stripe/Polar) or transactional emails (SMTP/Resend), persist the order/message in your database first and wire env-configured server handlers + `.env.example` instead of pretending a payment/email succeeded in client JS.",
    ];
  }

  return [];
}

export function getSelfAuditRubric(archetype: Archetype, platform: DomainPlatform): string[] {
  if (archetype === "game" && (platform === "roblox" || platform === "roblox_blender")) {
    return [
      "Did I ACTUALLY verify `A` turns LEFT and `D` turns RIGHT (and `W` drives forward) in live playtest — not just check '0 console errors'?",
      "Are the car, trees, and terrain props real high-detail meshes/assets (NOT blocky `Part` cars, melted Python `bmesh` blobs, or stacked green `Ball` trees)? If not, did I stop and tell the user honestly?",
      "If I created a Blender model, is it ACTUALLY imported and rigged inside Roblox Studio (not left sitting on disk)?",
      "Did I visually inspect close-up, wide, AND low ground-level screenshots to confirm ZERO floating rocks/trees/logs, zero clipped sign text, zero floating void edges, and hidden debug constraint lines?",
    ];
  }

  if (platform === "blender") {
    return [
      "Did I inspect BOTH multi-angle wide renders AND close-up zone renders (seating/dining, pool edge/loungers, staircase, kitchen/counters, balcony corners) to catch defects invisible from far away?",
      "Did I verify facing directions (every chair faces INWARD toward its table/fire-pit, kitchen counters/doors face the walkway, zero backwards props)?",
      "Did I verify via world-space `bound_box` checks and close-ups that ZERO railings slice through furniture, ZERO loungers clip into pool water/walls, ZERO backrests poke through seats, ZERO corners have unintended balustrade gaps, and ZERO legs/parts are detached?",
      "If recreating a reference photo/building, did I match exact geometry (e.g., straight vs. 180° U-turn half-landing stairs, solid concrete parapet vs. glass fence, exact room/zone positions) without inventing unrequested props or omitting key furniture?",
      "Is every part grounded properly at `Z = 0` (or exact deck height) with applied transforms, outward normals, real PBR roughness/normal detail, denoised clean glass (no speckled grain), hidden viewport empties/lights, and physical lighting?",
      "For vehicles/hard-surface hero models: are body panels cleanly separated with crisp creases (no wavy/melted Subsurf reflections) and true wheel-arch clearances?",
      "If photorealism was requested and `generate_3d`/`search_assets` were disabled or timed out, was I honest with the user about procedural Python limits before building?",
    ];
  }

  if (archetype === "game") {
    return [
      "Did I test every movement/steering input axis in live playtest rather than assuming signs are correct?",
      "Do the visuals honestly match the quality bar the user asked for (no primitive-shape shortcuts)?",
      "Are all HUD/UI labels unclipped and readable?",
    ];
  }

  if (archetype === "video") {
    return [
      "Did I actually render the `.mp4` (with `yuv420p`) and extract/inspect preview frames to confirm zero blank frames, clipped text, or overlapping titles?",
      "Are animations using smooth spring/bezier easing (not stiff linear tweens) with synced audio fades?",
    ];
  }

  if (archetype === "image") {
    return [
      "Did I generate the actual image file(s) at the requested resolution and visually verify sharp fonts, zero text clipping, and strong contrast?",
    ];
  }

  if (archetype === "ai_agent") {
    return [
      "Are all LLM API keys loaded strictly from server-side env vars, with `maxSteps`, timeouts, retries, and validated structured outputs?",
    ];
  }

  if (archetype === "saas") {
    return [
      "Is every protected endpoint/mutation enforcing server-side auth + ownership, and are billing webhooks signature-verified and idempotent?",
    ];
  }

  if (archetype === "mobile") {
    return [
      "Are SafeArea insets, KeyboardAvoidingView, >=44pt tap targets, and secure token storage properly implemented?",
    ];
  }

  if (archetype === "security") {
    return [
      "Did I verify unauthorized users, SQLi/XSS/traversal payloads, and missing auth headers are rejected with 400/401/403 in automated tests?",
      "Are all dependencies clean (`npm audit` / 0 high/critical CVEs) and zero secrets or stack traces leaked?",
    ];
  }

  if (archetype === "devops") {
    return [
      "Does the container run as a non-root user with zero baked-in secrets, a `.dockerignore`, and a working healthcheck/CI validation?",
    ];
  }

  if (archetype === "database") {
    return [
      "Are migrations safe/reversible, queries indexed without N+1 loops, and multi-tenant ownership/RLS enforced?",
    ];
  }

  if (archetype === "automation") {
    return [
      "Is the pipeline idempotent with schema-validated output, bounded retries, and zero hardcoded credentials or brittle sleeps?",
    ];
  }

  if (archetype === "chrome_ext") {
    return [
      "Is `manifest.json` valid Manifest V3 with minimal permissions, `chrome.storage` persistence (no fragile service-worker globals), and zero CSP violations?",
    ];
  }

  if (archetype === "desktop") {
    return [
      "Are `contextIsolation: true` and `nodeIntegration: false` enforced with a validated preload IPC bridge and OS app-data persistence?",
    ];
  }

  if (archetype === "cli_tool") {
    return [
      "Do `--help`, `--json`, `stdout`/`stderr` separation, and non-zero error exit codes pass automated CLI tests?",
    ];
  }

  if (archetype === "ui") {
    return [
      "Did I verify the rendered UI on both desktop and mobile sizes with zero clipped text or horizontal overflow?",
      "Do all interactive states (loading, empty, error, focus, hover) actually work?",
      "If the UI includes forms, orders, bookings, or user data (and static mockup was NOT requested), are they wired to a real backend & persistent database instead of fake `Math.random()` client-side simulations?",
    ];
  }

  if (archetype === "greenfield" || platform === "web") {
    return [
      "Did I verify the actual end-to-end behavior (not just 'compiled with 0 errors')?",
      "Do all interactive flows (forms, orders, bookings, carts, signups, CRUD) persist to a real backend & database and survive page/server reloads (NOT fake `Math.random()` / `setTimeout` simulations) — unless the user explicitly asked for a static mockup?",
      "Did I avoid leaving placeholder stubs or unintegrated files behind?",
      "Do all tests, typechecks, and builds pass cleanly?",
    ];
  }

  return [
    "Did I verify the actual end-to-end behavior (not just 'compiled with 0 errors')?",
    "Did I avoid leaving placeholder stubs or unintegrated files behind?",
    "Do all tests, typechecks, and builds pass cleanly?",
  ];
}

export function listPlaybooks(): Playbook[] {
  return Object.values(PLAYBOOKS);
}
