import type {
  BuzzwordTranslation,
  DomainPlatform,
  PromptContradiction,
  PromptDiagnostics,
  WorkspaceContext,
} from "../types.js";
import { detectPlaceboPhrases } from "./antislop.js";

export function detectPlatform(prompt: string, workspace: WorkspaceContext): DomainPlatform {
  const lower = prompt.toLowerCase();
  const hasRoblox = /\b(roblox|roblox studio|luau|rbxl|meshpart|surfaceappearance)\b/i.test(lower) || workspace.frameworks.includes("Roblox Studio");
  const hasBlender = /\b(blender|\.blend|fbx|glb|gltf)\b/i.test(lower) || workspace.frameworks.includes("Blender");

  if (hasRoblox && hasBlender) return "roblox_blender";
  if (hasRoblox) return "roblox";
  if (hasBlender) return "blender";
  if (/\b(unity|urp|hdrp|c#.*game)\b/i.test(lower)) return "unity";
  if (/\b(godot|gdscript)\b/i.test(lower)) return "godot";
  if (/\b(three\.?js|webgl|webgpu|babylon|spline|react three fiber)\b/i.test(lower) || workspace.frameworks.includes("Three.js")) {
    return "web_3d";
  }
  if (/\b(remotion)\b/i.test(lower)) return "remotion";
  if (/\b(manim|3blue1brown)\b/i.test(lower)) return "manim";
  if (/\b(ffmpeg|video\s+gen(eration)?|promo\s+video|motion\s+graphics|reel|tiktok\s+video|youtube\s+short|render\s+a?\s*video|mp4)\b/i.test(lower)) {
    return "ffmpeg";
  }
  if (/\b(image\s+gen(eration)?|og\s+image|thumbnail\s+gen|satori|sharp|canvas\s+image|svg\s+gen|poster\s+gen|banner\s+gen|imagen|flux|dall-?e|nano\s+banana)\b/i.test(lower)) {
    return "image_gen";
  }
  if (/\b(ai\s+agent|chatbot|rag\b|langchain|mcp\s+server|tool\s+calling|function\s+calling|llm|gemini\s+api|openai\s+api|claude\s+api|embeddings?)\b/i.test(lower)) {
    return "ai_sdk";
  }
  if (/\b(stripe|polar\.sh|lemon\s?squeezy|subscription|billing|paywall|saas|multi[- ]?tenant|rbac|webhooks?)\b/i.test(lower)) {
    return "saas_stack";
  }
  if (/\b(react\s+native|expo|flutter|swiftui|ios\s+app|android\s+app|mobile\s+app)\b/i.test(lower)) {
    return "mobile_app";
  }
  if (/\b(security\s+audit|harden|pentest|vulnerability|vulnerabilities|owasp|sqli|xss|csrf|ssrf|idor|rate\s+limit|not\s+secure|get(ting)?\s+hacked|csp\s+header)\b/i.test(lower)) {
    return "security_hardening";
  }
  if (/\b(docker|dockerfile|docker-compose|kubernetes|k8s|ci\/cd|github\s+actions|terraform|deploy(ment)?\s+pipeline|nginx|caddy)\b/i.test(lower)) {
    return "devops_cloud";
  }
  if (/\b(database\s+schema|migration|prisma\s+schema|drizzle\s+schema|postgres|rls\b|row[- ]level\s+security|sql\s+index|n\+1|query\s+performance)\b/i.test(lower)) {
    return "database_layer";
  }
  if (/\b(scrape|scraper|scraping|playwright\s+bot|browser\s+automation|etl\b|data\s+pipeline|cron\s+job|automate\s+workflow)\b/i.test(lower)) {
    return "automation_etl";
  }
  if (/\b(chrome\s+extension|browser\s+extension|manifest\s*v3|firefox\s+add-?on|extension\s+popup)\b/i.test(lower)) {
    return "chrome_ext";
  }
  if (/\b(electron\s+app|tauri\s+app|desktop\s+app|menubar\s+app|system\s+tray)\b/i.test(lower)) {
    return "desktop_app";
  }
  if (/\b(cli|command[- ]?line|terminal tool)\b/i.test(lower)) return "cli";
  if (/\b(api|backend|endpoint|rest|graphql|database|postgres|prisma)\b/i.test(lower)) return "backend";
  if (/\b(react|next\.?js|vue|svelte|tailwind|html|css|web app|website|landing page|login page|navbar|dashboard)\b/i.test(lower)) {
    return "web";
  }
  return "general";
}

function detectContradictions(prompt: string, platform: DomainPlatform): PromptContradiction[] {
  const contradictions: PromptContradiction[] = [];
  const lower = prompt.toLowerCase();

  // 1. Movement axis contradiction ("only go forwards and backwards" vs "go left and right")
  const onlyForwardBack = lower.match(/(only\s+(go|move)\s+forwards?\s+and\s+backwards?|only\s+2d|1d\s+movement)/i);
  const leftRight = lower.match(/(able\s+to\s+go\s+left\s+and\s+right|steer\s+left\s+and\s+right|move\s+left\s+and\s+right|full\s+3d\s+steering)/i);
  if (onlyForwardBack && leftRight) {
    contradictions.push({
      id: "movement_axis_conflict",
      summary: "Movement constraints conflict: 1D forward/backward vs. 3D left/right steering",
      quoteA: onlyForwardBack[0],
      quoteB: leftRight[0],
      suggestedResolution:
        "Decide between (A) full 3D steering on a wide off-road track with pitch control (wheelie/stoppie), or (B) a guided 2.5D corridor with subtle lane shifting.",
    });
  }

  // 2. Photorealistic / ultra-high-poly vs Roblox real-time engine limits
  if (
    (platform === "roblox" || platform === "roblox_blender") &&
    /\b(photorealistic|look(ing)?\s+real|extremely\s+realistic|unreal(\s+engine)?|no\s+low\s+pol+y|not\s+low\s+pol+y)\b/i.test(lower)
  ) {
    contradictions.push({
      id: "roblox_realism_budget",
      summary: "Photorealistic / ultra-high-poly expectations must fit Roblox's real-time performance & MeshPart limits",
      quoteA: "photorealistic / extremely realistic / not low poly",
      quoteB: "Roblox Studio real-time 60 FPS engine (20k-tri MeshPart cap & mobile/PC streaming)",
      suggestedResolution:
        "Achieve photorealism via mid-poly game-ready topology (<=10k–15k tris per MeshPart) + baked 2K PBR maps (Albedo, Normal, Roughness, Metalness via SurfaceAppearance) + Future lighting, Atmosphere, DepthOfField, and ColorCorrection—never raw million-poly sculpts.",
    });
  }

  // 3. "Don't change anything" vs "redesign / rewrite"
  if (/\b(don'?t\s+change|keep\s+everything\s+the\s+same)\b/i.test(lower) && /\b(redesign|rewrite|overhaul|completely\s+new)\b/i.test(lower)) {
    contradictions.push({
      id: "preserve_vs_rewrite",
      summary: "Prompt asks to keep everything unchanged while also requesting a full redesign/rewrite",
      quoteA: "keep everything / don't change",
      quoteB: "redesign / rewrite / overhaul",
      suggestedResolution: "Clarify which behaviors or contracts must stay identical and which layers may be rebuilt.",
    });
  }

  // 4. "Free / no API key / local-only" vs paid cloud APIs
  const wantsFreeLocal = /\b(free|no\s+api\s+key|without\s+paying|zero\s+cost|100%\s+local|offline)\b/i.test(lower);
  const namesPaidApi = /\b(openai|gpt-4|claude\s+api|elevenlabs|kling|midjourney|runway|veo|stripe\s+live)\b/i.test(lower);
  if (wantsFreeLocal && namesPaidApi) {
    contradictions.push({
      id: "free_vs_paid_api",
      summary: "Prompt asks for free/local/no-API-key execution while naming a paid external API",
      quoteA: "free / no API key / local",
      quoteB: "paid external API (OpenAI / ElevenLabs / Kling / etc.)",
      suggestedResolution:
        "Choose either a 100% free local tool/database (SQLite, FFmpeg, local Ollama) OR wire the paid API cleanly via `.env` + `.env.example` with user-supplied credentials.",
    });
  }

  return contradictions;
}

function detectScopeItems(prompt: string): string[] {
  const lower = prompt.toLowerCase();
  const items: string[] = [];

  const detectors: Array<[RegExp, string]> = [
    [/\b(\d+|multiple|different)\s+(different\s+)?(maps?|biomes?|levels?|worlds?)\b/i, "Multiple maps / biomes"],
    [/\b(\d+|multiple|different)\s+(different\s+)?(cars?|vehicles?|models?|characters?)\b/i, "Multiple custom 3D vehicle/character models"],
    [/\b(blender|3d\s+models?|photorealistic\s+models?)\b/i, "Custom Blender 3D asset pipeline & PBR texturing"],
    [/\b(physics|wheelie|stoppie|suspension|real\s+life)\b/i, "Custom vehicle suspension & pitch/wheelie/stoppie physics"],
    [/\b(terrain|dirt|mud|snow|desert|forest|biome)\b/i, "High-detail terrain sculpting & material blending"],
    [/\b(dirt\s+getting\s+shot|particles?|vfx|dust|smoke|skid|effect)\b/i, "Dynamic tire-surface particle VFX (dirt/dust kickup)"],
    [/\b(sound|audio|sfx|engine\s+sound|music)\b/i, "Dynamic RPM-based engine & surface audio system"],
    [/\b(multiplayer|online|leaderboard|shop|upgrades?|garage|coins?)\b/i, "Progression / economy / multiplayer backend"],
    [/\b(login|auth|sign\s?in|register)\b/i, "Authentication system"],
    [/\b(dashboard|admin|analytics)\b/i, "Dashboard / analytics UI"],
    [/\b(database|save|persist|backend|api)\b/i, "Data persistence / backend API"],
  ];

  for (const [regex, label] of detectors) {
    if (regex.test(lower)) items.push(label);
  }
  return items;
}

function translateBuzzwords(prompt: string, platform: DomainPlatform): BuzzwordTranslation[] {
  const lower = prompt.toLowerCase();
  const translations: BuzzwordTranslation[] = [];

  if (/\b(photorealistic|looking\s+real|extremely\s+realistic|look\s+unreal)\b/i.test(lower)) {
    translations.push({
      phrase: "photorealistic / looking real / unreal graphics",
      engineeringMeaning:
        platform === "roblox" || platform === "roblox_blender"
          ? "Lighting.Technology = Future, PBR SurfaceAppearance (Albedo + Normal + Roughness + Metalness), Sky + Atmosphere + SunRays + Bloom + ColorCorrection, and high-res baked normal maps on game-ready topology."
          : "PBR materials (Albedo/Normal/Roughness/Metallic), HDRI environment lighting, physically accurate shadows, ACES Filmic tone mapping, and subtle post-processing.",
    });
  }

  if (/\b(wheelie|stoppie)\b/i.test(lower)) {
    translations.push({
      phrase: "wheelie on accelerate / stoppie on brake",
      engineeringMeaning:
        "Tuned center-of-mass offset + spring/damper suspension travel + controlled pitch torque (AngularVelocity / VectorForce pitch assist) capped to prevent uncontrollable backflips while preserving Hill Climb Racing feel.",
    });
  }

  if (/\b(dirt\s+getting\s+shot|shot\s+up\s+by\s+the\s+tires)\b/i.test(lower)) {
    translations.push({
      phrase: "dirt getting shot up by the tires",
      engineeringMeaning:
        "Per-wheel ground-contact raycast + wheel-slip/speed check driving attached ParticleEmitters (dirt chunks + dust cloud) whose emission rate and velocity scale with RPM and terrain material (Mud, Ground, Grass, Sand).",
    });
  }

  if (/\b(realistic\s+car\s+sounds|car\s+sounds)\b/i.test(lower)) {
    translations.push({
      phrase: "realistic car sounds",
      engineeringMeaning:
        "Layered audio controller: idle/throttle engine loop with PlaybackSpeed modulated smoothly by wheel RPM/throttle, tire-gravel loop scaled by slip/ground contact, and suspension thud on landing impacts.",
    });
  }

  if (/\b(behaves?\s+like\s+real\s+life|physics\s+work)\b/i.test(lower)) {
    translations.push({
      phrase: "behaves like real life and the physics work",
      engineeringMeaning:
        "Constraint-based chassis (CylindricalConstraint + SpringConstraint per wheel with tuned Stiffness, Damping, FreeLength, and CustomPhysicalProperties friction/density) tested on steep inclines, jumps, and landings.",
    });
  }

  if (/\b(cinematic\s+video|smooth\s+animations?|viral\s+video|promo\s+video|motion\s+graphics)\b/i.test(lower)) {
    translations.push({
      phrase: "cinematic / smooth / viral video",
      engineeringMeaning:
        "Explicit scene storyboard (seconds/frames), spring/cubic-bezier easing (never linear tweens), 8–10% safe margins, bold typography hierarchy, synced audio fades, and H.264 `yuv420p` `.mp4` render + extracted keyframe visual QA.",
    });
  }

  if (/\b(high[- ]?res\s+image|viral\s+thumbnail|og\s+image|generate\s+images?\s+with\s+code|crisp\s+graphics)\b/i.test(lower)) {
    translations.push({
      phrase: "high-res / crisp programmatic images",
      engineeringMeaning:
        "Explicit pixel dimensions + 2x retina scale, bundled custom fonts, safe text wrapping/clamping, strong foreground/background contrast, and visual inspection of rendered PNG/SVG output.",
    });
  }

  if (/\b(make\s+it\s+responsive|mobile\s+friendly|work\s+on\s+mobile)\b/i.test(lower)) {
    translations.push({
      phrase: "make it responsive / mobile friendly",
      engineeringMeaning:
        "Test at 375px mobile, 768px tablet, and 1280px+ desktop viewports with zero horizontal overflow, >=44px tap targets, stacked mobile grids, and readable >=16px body text.",
    });
  }

  if (/\b(make\s+it\s+fast|speed\s+up|optimize\s+performance)\b/i.test(lower)) {
    translations.push({
      phrase: "make it fast / optimize",
      engineeringMeaning:
        "Measure first, eliminate N+1 queries / redundant re-renders, add targeted DB indexes or pagination/debounce, and verify latency or bundle improvement.",
    });
  }

  if (/\b(add\s+search|search\s+bar|filter\s+and\s+search)\b/i.test(lower)) {
    translations.push({
      phrase: "add search / filter",
      engineeringMeaning:
        "Debounced input (`250ms`), case-insensitive server/indexed query with URL-synced state, empty-results state, and clear-filter reset.",
    });
  }

  if (/\b(add\s+dark\s+mode|theme\s+toggle|dark\/light)\b/i.test(lower)) {
    translations.push({
      phrase: "add dark mode / theme toggle",
      engineeringMeaning:
        "CSS custom properties for both themes (tinted neutrals, no pure #000/#fff), `prefers-color-scheme` default, and persisted `localStorage` toggle without flash on load.",
    });
  }

  if (/\b(add\s+file\s+upload|upload\s+images?|upload\s+files?)\b/i.test(lower)) {
    translations.push({
      phrase: "add file / image upload",
      engineeringMeaning:
        "Allowlisted MIME types + extensions, strict byte-size cap, sanitized filenames (never trust client `originalname`), and non-executable upload storage.",
    });
  }

  if (/\b(make\s+it\s+real[- ]?time|live\s+updates?|websockets?)\b/i.test(lower)) {
    translations.push({
      phrase: "real-time / live updates",
      engineeringMeaning:
        "WebSocket or SSE channel with heartbeat/reconnect backoff, clean listener cleanup on unmount, and server-side auth on subscription.",
    });
  }

  if (/\b(make\s+it\s+accessible|a11y|accessibility)\b/i.test(lower)) {
    translations.push({
      phrase: "make it accessible",
      engineeringMeaning:
        "Semantic landmarks (`main`, `nav`), sequential headings (`h1->h2->h3`), visible `:focus-visible` rings, keyboard Escape/Enter handling, and WCAG AA contrast (>=4.5:1).",
    });
  }

  if (/\b(and\s+so\s+on|etc\.?|stuff\s+like\s+that|kinda|cool|nice)\b/i.test(lower)) {
    translations.push({
      phrase: "vague fillers ('and so on', 'kinda', 'cool')",
      engineeringMeaning:
        "Replace open-ended fillers with explicit, testable requirements and concrete acceptance criteria before building.",
    });
  }

  return translations;
}

function extractSystems(prompt: string): Record<string, string[]> {
  const sentences = prompt
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const buckets: Record<string, string[]> = {
    "Core Concept & Gameplay": [],
    "Controls & Physics": [],
    "Visuals, Models & Terrain": [],
    "VFX & Audio": [],
    "Content & Scope (Maps / Vehicles / Features)": [],
  };

  for (const s of sentences) {
    if (/\b(forward|backward|wheelie|stoppie|left|right|steer|physics|real\s+life|drive)\b/i.test(s)) {
      buckets["Controls & Physics"].push(s);
    } else if (/\b(dirt|effect|tire|sound|audio|sfx|particle|dust)\b/i.test(s)) {
      buckets["VFX & Audio"].push(s);
    } else if (/\b(map|biome|different\s+car|car\s+models|level|upgrade|mode)\b/i.test(s)) {
      buckets["Content & Scope (Maps / Vehicles / Features)"].push(s);
    } else if (/\b(photorealistic|real|blender|model|pol+y|graphic|unreal|terrain|quality)\b/i.test(s)) {
      buckets["Visuals, Models & Terrain"].push(s);
    } else {
      buckets["Core Concept & Gameplay"].push(s);
    }
  }

  // Remove empty buckets
  for (const key of Object.keys(buckets)) {
    if (buckets[key].length === 0) delete buckets[key];
  }
  return buckets;
}

function detectNeedsFunctionalBackend(prompt: string, platform: DomainPlatform): boolean {
  const lower = prompt.toLowerCase();
  const isWebPlatform = platform === "web" || platform === "saas_stack" || platform === "general";
  if (!isWebPlatform) return false;

  const isPureMaintenance =
    /^\s*(fix|debug|refactor|clean\s*up|rename|move|optimize|update\s+the\s+css|change\s+the\s+color)\b/i.test(lower);
  if (isPureMaintenance) return false;

  const explicitlyStatic =
    /\b(static\s+(site|html|page|mockup|prototype|demo)|mockup\s+only|ui[- ]?only|frontend[- ]?only|no\s+backend|without\s+(a\s+)?backend|wireframe|html[- ]?only|just\s+(the\s+)?(html|css|ui|design|layout))\b/i.test(
      lower
    );
  if (explicitlyStatic) return false;

  return /\b(website|web\s*site|web\s*app|landing\s+page|shop|store|e-?commerce|bakery|restaurant|caf[eé]|salon|clinic|hotel|booking|reservation|checkout|cart|order(s|ing)?|contact\s+form|waitlist|newsletter|dashboard|portal|todo|tracker|crm|blog|forum|marketplace)\b/i.test(
    lower
  );
}

export function diagnosePrompt(prompt: string, workspace: WorkspaceContext): PromptDiagnostics {
  const platform = detectPlatform(prompt, workspace);
  const contradictions = detectContradictions(prompt, platform);
  const scopeItems = detectScopeItems(prompt);
  const isScopeOverloaded = scopeItems.length >= 4;
  const domainBuzzwords = translateBuzzwords(prompt, platform);
  const placeboMatches = detectPlaceboPhrases(prompt);
  const explicitAntiSlop = placeboMatches.some((m) => m.id === "no_ai_slop");
  const needsImprovementTriage = placeboMatches.some((m) => Boolean(m.triggersTriageQuestion));
  const needsFunctionalBackend = detectNeedsFunctionalBackend(prompt, platform);
  const isSecurityCritical =
    /\b(auth|login|sign ?in|register|password|session|jwt|oauth|payment|checkout|stripe|polar|webhook|upload|sql|database|admin|rbac)\b/i.test(
      prompt
    );

  const buzzwordTranslations: BuzzwordTranslation[] = [
    ...placeboMatches.map(({ phrase, engineeringMeaning }) => ({ phrase, engineeringMeaning })),
    ...domainBuzzwords,
  ];
  const extractedSystems = extractSystems(prompt);

  return {
    platform,
    contradictions,
    scopeItems,
    isScopeOverloaded,
    buzzwordTranslations,
    explicitAntiSlop,
    needsImprovementTriage,
    needsFunctionalBackend,
    isSecurityCritical,
    extractedSystems,
  };
}
