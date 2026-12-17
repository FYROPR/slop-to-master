import type { Archetype, ClarifyingQuestion, PromptDiagnostics, WorkspaceContext } from "../types.js";

const MAX_QUESTIONS = 3;

export function detectClarifyingQuestions(
  prompt: string,
  archetype: Archetype,
  workspace: WorkspaceContext,
  diagnostics: PromptDiagnostics,
  existingAnswers?: Record<string, string>
): ClarifyingQuestion[] {
  const answered = new Set(Object.keys(existingAnswers ?? {}));
  const questions: ClarifyingQuestion[] = [];
  const lower = prompt.toLowerCase();

  const pushIfUnanswered = (q: ClarifyingQuestion): void => {
    if (questions.length >= MAX_QUESTIONS) return;
    if (answered.has(q.id)) return;
    questions.push(q);
  };

  // Priority 1: Always resolve detected contradictions first!
  for (const conflict of diagnostics.contradictions) {
    if (conflict.id === "movement_axis_conflict") {
      pushIfUnanswered({
        id: "movement_style",
        question: "You mentioned both 'only forwards/backwards' and 'able to go left and right' — how should steering work?",
        options: [
          "Full 3D off-road steering (W/S throttle/brake + A/D steer + Q/E or Shift/Ctrl pitch for wheelie/stoppie)",
          "2.5D Hill Climb corridor (mostly forward/backward with gentle left/right lane shifting)",
          "Classic Hill Climb controls (W/S accelerates & pitches, A/D steers on a wide 3D hill track)",
        ],
        reason: "Contradictory movement rules will cause the AI to build the wrong vehicle controller and camera.",
      });
    }
  }

  // Priority 1B: Vague upgrade / "make it 100x better" triage question
  if (diagnostics.needsImprovementTriage) {
    const specifiesWhatToImprove =
      /\b(slow|latency|bundle|layout|color|font|contrast|bug|crash|test|security|mobile|responsive|copy|wording|spacing)\b/i.test(
        lower
      );
    if (!specifiesWhatToImprove) {
      pushIfUnanswered({
        id: "improvement_focus",
        question: "What specifically feels weak or needs the biggest upgrade right now?",
        options: [
          "Visual design & polish (less generic/AI-slop, better layout, typography & contrast)",
          "UX & functionality (smoother flow, missing features, better edge-case handling)",
          "Code quality & speed (cleaner structure, faster performance, fewer bugs)",
          "All of the above — audit it first and tell me the top 3 concrete fixes before editing",
        ],
        reason: "Phrases like 'make it 100x better' don't tell the AI what's actually wrong; picking a target produces real upgrades instead of random bloat.",
      });
    }
  }

  // Priority 2: Scope overload vertical-slice lock
  if (diagnostics.isScopeOverloaded) {
    const isGame = archetype === "game";
    pushIfUnanswered({
      id: "delivery_scope",
      question: isGame
        ? `This asks for ${diagnostics.scopeItems.length} major systems at once (multiple maps, multiple Blender cars, physics, VFX, audio). How should we build it?`
        : `This asks for ${diagnostics.scopeItems.length} major systems at once. How should we pace the build?`,
      options: isGame
        ? [
            "Phase 1 Vertical Slice first (1 detailed Blender car + 1 biome + nailed wheelie/stoppie physics + dirt VFX + audio), then scale to 3 biomes & more cars (Recommended)",
            "Scaffold the full architecture (3 biome stubs + vehicle swapper + core physics) in one pass, then polish assets",
            "Focus on the Luau vehicle physics & gameplay prototype first with placeholder meshes, then swap in Blender PBR models",
          ]
        : [
            "Build a working Phase 1 Vertical Slice first, then expand to remaining modules (Recommended)",
            "Scaffold all modules in one pass with clean interfaces and basic implementations",
          ],
      reason: "Locking a vertical slice prevents half-finished assets and broken physics from trying to do everything in one giant turn.",
    });
  }

  // Priority 3: Game-specific forks (biomes / vehicles / camera)
  if (archetype === "game") {
    if (/\b(\d+|different|multiple)\s+(different\s+)?(maps?|biomes?)\b/i.test(lower)) {
      const namesBiomes = /\b(desert|snow|arctic|forest|mud|jungle|volcano|mountain|canyon|swamp|city)\b/i.test(lower);
      if (!namesBiomes) {
        pushIfUnanswered({
          id: "biomes_and_camera",
          question: "Which 3 biomes and camera perspective do you want?",
          options: [
            "Dirt Forest Trail, Muddy Canyon, Snowy Mountain Peak — 3rd-person chase camera (Recommended)",
            "Desert Dunes, Rocky Alps, Volcanic Ridge — angled 2.5D side-chase camera",
            "I'll name my own 3 biomes & camera angle",
          ],
          reason: "Locks terrain materials, lighting mood, and particle colors (dirt vs mud vs snow) upfront.",
        });
      }
    }
  }

  // Priority 3A: Blender 3D modeling workflow (greybox-first vs direct build)
  if (diagnostics.platform === "blender" || diagnostics.platform === "roblox_blender") {
    const specifiesWorkflow = /\b(greybox|graybox|blockout|block[- ]out|direct\s+build|without\s+greybox|no\s+greybox)\b/i.test(lower);
    if (!specifiesWorkflow) {
      pushIfUnanswered({
        id: "blender_workflow",
        question: "How should we build this 3D model in Blender?",
        options: [
          "Greybox first — block out proportions & walkable layout first, then upgrade to detailed PBR geometry (Recommended)",
          "Direct build — model the final detailed geometry directly in one pass (faster for simple props)",
        ],
        reason:
          "Greyboxing first locks scale, alignment, and room/part proportions before detailing; direct build is faster for standalone props.",
      });
    }
  }

  // Priority 3B: Video generation forks (format & engine)
  if (archetype === "video") {
    const specifiesFormat = /\b(16:9|9:16|1:1|1920x1080|1080x1920|4k|vertical|landscape|square|shorts?|reels?|tiktok)\b/i.test(lower);
    if (!specifiesFormat) {
      pushIfUnanswered({
        id: "video_format",
        question: "What video format, aspect ratio, and length should this render?",
        options: [
          "16:9 Landscape (1920×1080, 30–60 FPS) — YouTube / Product Demo (Recommended)",
          "9:16 Vertical (1080×1920, 30–60 FPS) — Reels / TikTok / Shorts",
          "1:1 Square (1080×1080) — Social Feed",
        ],
        reason: "Layout, safe margins, and typography scale completely differently between 16:9 and 9:16.",
      });
    }
    const specifiesEngine = /\b(remotion|ffmpeg|manim|canvas|webcodecs|veo|sora|kling)\b/i.test(lower);
    if (!specifiesEngine) {
      pushIfUnanswered({
        id: "video_engine",
        question: "Which code-based video engine should we build with?",
        options: [
          "Remotion (React + TypeScript) — best for sleek UI, motion graphics & product promos (Recommended)",
          "Manim (Python) — best for math, diagrams & educational explainers",
          "FFmpeg + Node/Python — best for fast clip assembly, subtitles & batch processing",
        ],
        reason: "Locks the exact project scaffold and rendering pipeline upfront.",
      });
    }
  }

  // Priority 3C: Image generation forks (engine & dimensions)
  if (archetype === "image") {
    const specifiesImgEngine = /\b(satori|sharp|canvas|svg|glsl|shader|gemini|imagen|openai|dall-?e|flux)\b/i.test(lower);
    if (!specifiesImgEngine) {
      pushIfUnanswered({
        id: "image_engine",
        question: "How should these images be generated in code?",
        options: [
          "Programmatic HTML/CSS → PNG (Satori / Sharp / Canvas) — pixel-perfect OG cards, banners & charts (Recommended)",
          "AI Image Generation API (Gemini / Imagen / OpenAI / Flux) — photorealistic or illustrated art",
          "Procedural SVG / WebGL Shader — crisp vector graphics or generative art",
        ],
        reason: "Determines whether we need an AI API client or a local deterministic rendering pipeline.",
      });
    }
  }

  // Priority 3D: AI Agent / SaaS / Mobile forks
  if (archetype === "ai_agent") {
    const specifiesProvider = /\b(gemini|google|openai|gpt|claude|anthropic|ollama|local|mcp)\b/i.test(lower);
    if (!specifiesProvider) {
      pushIfUnanswered({
        id: "ai_provider",
        question: "Which AI provider / SDK should power this agent?",
        options: [
          "Google Gemini (@google/genai) (Recommended)",
          "OpenAI (openai SDK)",
          "Anthropic Claude (@anthropic-ai/sdk)",
          "Local / Open-source (Ollama / OpenAI-compatible)",
        ],
        reason: "Ensures we use the exact current official SDK and structured-output APIs.",
      });
    }
  }

  if (archetype === "saas") {
    const specifiesBilling = /\b(polar|stripe|lemon\s?squeezy|paddle|none|no\s+billing)\b/i.test(lower);
    if (!specifiesBilling) {
      pushIfUnanswered({
        id: "billing_provider",
        question: "Which payment / billing provider should we integrate?",
        options: [
          "Polar.sh (Merchant of Record + built-in License Keys) (Recommended)",
          "Stripe (Checkout + Subscriptions + Webhooks)",
          "Lemon Squeezy (Merchant of Record)",
        ],
        reason: "Webhook verification, checkout sessions, and tax handling differ per provider.",
      });
    }
  }

  if (archetype === "mobile") {
    const specifiesMobileFw = /\b(react\s+native|expo|flutter|swiftui|kotlin|capacitor|pwa)\b/i.test(lower);
    if (!specifiesMobileFw) {
      pushIfUnanswered({
        id: "mobile_framework",
        question: "Which mobile framework do you want to build with?",
        options: [
          "React Native + Expo (TypeScript) — iOS & Android from one codebase (Recommended)",
          "Flutter (Dart) — iOS & Android",
          "Mobile-first PWA (React + Tailwind) — instant installable web app",
        ],
        reason: "Prevents scaffolding the wrong native toolchain.",
      });
    }
  }

  // Priority 3E: Functional website (real backend + DB) vs static frontend mockup
  if (
    diagnostics.needsFunctionalBackend &&
    (archetype === "greenfield" || archetype === "ui" || archetype === "feature" || archetype === "saas")
  ) {
    const hasBackendInRepo = workspace.frameworks.some((fw) =>
      ["Express", "Fastify", "Hono", "Next.js", "Prisma", "Drizzle ORM", "Supabase", "Firebase", "FastAPI", "Django"].includes(fw)
    );
    const specifiesBackendOrStorage =
      /\b(sqlite|better-sqlite3|postgres|postgresql|mysql|mongo|supabase|firebase|prisma|drizzle|express|fastify|hono|fastapi|django|flask|node\.?js\s+backend|rest\s+api|api\s+routes?|localstorage|json\s+file)\b/i.test(
        lower
      );
    if (!hasBackendInRepo && !specifiesBackendOrStorage) {
      pushIfUnanswered({
        id: "site_functionality",
        question: "Should this website have a real working backend & database, or is a static frontend mockup enough?",
        options: [
          "Full-stack functional website — real backend API + persistent SQLite database so forms, orders & bookings actually save (Recommended)",
          "Full-stack with cloud database / BaaS (Postgres, Supabase, or Firebase)",
          "Static frontend mockup only — hardcoded demo data & simulated UI states (no real backend)",
        ],
        reason:
          "Prevents silently building a fake static demo with Math.random() confirmations when you actually want a working website.",
      });
    }
  }

  // 4. Greenfield stack / platform fork (non-game)
  if (archetype === "greenfield") {
    const mentionsStack =
      /\b(react|next\.?js|vite|vue|svelte|astro|html|node|express|python|fastapi|django|flask|rust|go|cli|electron|mobile|react native|flutter|unity|godot|roblox)\b/i.test(
        prompt
      );
    if (!mentionsStack && workspace.frameworks.length === 0 && workspace.languages.length === 0) {
      pushIfUnanswered({
        id: "platform_stack",
        question: "What kind of app and tech stack should this be built with?",
        options: diagnostics.needsFunctionalBackend
          ? [
              "Full-stack Web app — Node.js (Express/Hono) + SQLite + modern frontend (zero external setup, Recommended)",
              "Full-stack Web app — Next.js + TypeScript + SQLite/Prisma",
              "Frontend-only Web app — React + TypeScript + Vite + Tailwind",
              "Backend / API — Node.js + TypeScript (or Python FastAPI)",
            ]
          : [
              "Web app — React + TypeScript + Vite + Tailwind (Recommended)",
              "Full-stack Web app — Next.js + TypeScript",
              "Backend / API — Node.js + TypeScript (or Python FastAPI)",
              "CLI / Local Tool — Node.js + TypeScript",
            ],
        reason: "Empty workspace has no existing stack; picking this prevents scaffolding the wrong runtime.",
      });
    }
  }

  // 5. Auth / Login fork
  if (/\b(login|sign ?in|sign ?up|register|auth(entication)?|account)\b/i.test(lower)) {
    const specifiesAuthMode =
      /\b(oauth|google|github|email|password|magic link|jwt|session|supabase|firebase|clerk|nextauth|mock|ui[- ]?only|fake)\b/i.test(
        lower
      );
    if (!specifiesAuthMode) {
      pushIfUnanswered({
        id: "auth_scope",
        question: "How should authentication work here?",
        options: [
          "Email + password with real backend/session handling",
          "OAuth (Google/GitHub) + Email via an auth provider",
          "Frontend UI + mock/local state first (wire real backend later)",
        ],
        reason: "Auth implementation differs drastically between UI-only, custom backend, and OAuth.",
      });
    }
  }

  // 6. Data persistence fork (skip if site_functionality already covers backend/DB choice)
  const askedSiteFunctionality = questions.some((q) => q.id === "site_functionality") || answered.has("site_functionality");
  if (
    !askedSiteFunctionality &&
    (archetype === "greenfield" || archetype === "feature" || archetype === "api") &&
    /\b(save|store|persist|dashboard|todo|tracker|notes?|crm|blog|shop|cart|inventory|users?|posts?|database|history)\b/i.test(
      lower
    )
  ) {
    const hasDbInRepo = workspace.frameworks.some((fw) =>
      ["Prisma", "Drizzle ORM", "Supabase", "Firebase"].includes(fw)
    );
    const specifiesStorage =
      /\b(localstorage|in[- ]?memory|json file|sqlite|postgres|mysql|mongo|supabase|firebase|prisma|drizzle|mock)\b/i.test(
        lower
      );
    if (!hasDbInRepo && !specifiesStorage) {
      pushIfUnanswered({
        id: "data_storage",
        question: "Where should the app's data be stored?",
        options: [
          "Browser localStorage / local JSON file (zero setup, instant)",
          "SQLite / local database (structured queries, still local)",
          "External database / BaaS (Postgres, Supabase, Firebase)",
        ],
        reason: "Prevents guessing between quick local persistence and a full database setup.",
      });
    }
  }

  // 7. Ultra-vague bugfix without error message or symptom
  if (archetype === "bugfix") {
    const wordCount = prompt.trim().split(/\s+/).length;
    const hasSymptom =
      /\b(error|exception|stack|crash|404|500|overflow|blank|white screen|infinite loop|slow|wrong|missing|undefined|null|fails? when|doesn'?t)\b/i.test(
        lower
      ) && wordCount >= 7;
    if (!hasSymptom) {
      pushIfUnanswered({
        id: "bug_repro",
        question: "What exact broken behavior or error are you seeing, and how do you trigger it?",
        options: [
          "UI looks broken / misaligned / unresponsive",
          "Runtime crash or console/terminal error (I'll paste it)",
          "Wrong data or logic output (no crash, just wrong result)",
        ],
        reason: "Pinpointing the symptom lets the AI jump straight to the right root cause.",
      });
    }
  }

  // 8. UI visual direction when styling/redesigning without specifying style
  if (
    archetype === "ui" &&
    /\b(cool|nice|modern|pretty|good|redesign|makeover|landing page|portfolio|dashboard)\b/i.test(lower)
  ) {
    const specifiesStyle =
      /\b(minimal|dark|light|glass|brutalist|corporate|playful|match existing|same style|shadcn|material)\b/i.test(
        lower
      );
    if (!specifiesStyle) {
      pushIfUnanswered({
        id: "visual_style",
        question: "What visual style should this follow?",
        options: [
          workspace.isGreenfield
            ? "Clean & modern dark theme with crisp contrast (Recommended)"
            : "Match the existing app's design system & theme (Recommended)",
          "Minimal & airy light mode (Notion / Linear inspired)",
          "Bold & expressive with rich accents and micro-animations",
        ],
        reason: "Words like 'cool' or 'modern' are subjective; locking a direction gets a one-shot visual win.",
      });
    }
  }

  // 9. Refactor behavior-preservation check
  if (archetype === "refactor") {
    const specifiesBehavior = /\b(keep|preserve|same behavior|no behavior change|also add|change how)\b/i.test(lower);
    if (!specifiesBehavior && prompt.trim().split(/\s+/).length < 14) {
      pushIfUnanswered({
        id: "refactor_scope",
        question: "Should this refactor strictly preserve existing behavior?",
        options: [
          "Yes — strict refactor only (same behavior, cleaner code)",
          "Refactor + fix obvious bugs along the way",
          "Refactor + add new improvements (I'll specify)",
        ],
        reason: "Clarifies whether the AI should keep contracts identical or evolve behavior.",
      });
    }
  }

  return questions;
}
