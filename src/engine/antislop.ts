import type { Archetype, BuzzwordTranslation } from "../types.js";

export interface PlaceboMatch extends BuzzwordTranslation {
  id: string;
  triggersTriageQuestion?: boolean;
}

export const ANTI_SLOP_VISUAL_RULES: string[] = [
  "THE LOGO SWAP TEST (ROOT DEFINITION OF WEBSITE AI SLOP): AI slop is generic template assembly—if you could swap the logo and 3 nouns and the exact same layout would work for a SaaS app, a dentist, or a ramen shop, it is AI slop. Design from the specific subject matter and real content, not a statistical average template.",
  "COMMIT TO A POSITIVE NON-TEMPLATE HERO BLUEPRINT FIRST (BEFORE WRITING HTML/CSS): Explicitly choose ONE human editorial hero structure instead of the AI 50/50 split (`Left: kicker + H1 + paragraph + 2 buttons + 3-stat strip | Right: photo`): (A) Full-Bleed 100vh Photographic Cover with bold typography anchored in one corner and 1 quiet link; (B) Print Magazine Masthead spanning 100% width across the top with an asymmetric photo grid underneath; or (C) Product-First Interactive Canvas putting the actual working menu/app/tool right at the top.",
  "KILL THE COOKIE-CUTTER 3-CARD GRID & REPETITIVE SECTION RHYTHM: Never default to the factory AI skeleton (`Centered hero -> 3 equal icon cards -> 3-tier pricing with middle badge -> FAQ accordion`). Match every section's layout to its real content (interactive table/menu for schedules or catalogs, asymmetric editorial split, single full-width quote, or live tool) and never repeat the same card-grid layout twice on one page.",
  "ZERO AI MICRO-CLICHÉS: Never put a decorative kicker/eyebrow element above `<h1>` (in ANY language), never add a navbar pulsing status-dot pill (`● LIVE / OPEN`), never stack a horizontal 3-or-4-column mini-stat strip under hero buttons, never nest cards inside cards, and never default to 2 side-by-side CTA buttons when 1 clear action is stronger.",
  "INTENTIONAL TYPOGRAPHY, COLOR & PERSONALITY: Pair expressive display + body typography (never default Inter/Roboto/Arial everywhere), avoid pure `#000000`/`#ffffff` extremes in favor of tinted neutrals (OKLCH) with a <=10% accent budget, keep sequential headings (`h1 → h2 → h3`), and anchor every section in real, specific domain details (real names, prices, constraints, photography, or live UI) instead of generic placeholders.",
];

export const ANTI_SLOP_CODE_RULES: string[] = [
  "NO COPY-PASTE BLOAT OR DUPLICATED UTILITIES (ANTI-GITCLEAR CLONES): Before writing a helper, validator, or data fetcher, check if one already exists in the repo and reuse it. Never copy-paste the same 5+ line block across files with minor tweaks—extract one clean shared function.",
  "NO SINGLE-USE WRAPPERS, BLOATED DIFFS, OR ACCIDENTAL GOD FILES: Keep changes surgical and proportional to the task. Do not invent unnecessary factory classes, pass-through wrappers called once, or dump UI, business logic, and DB queries into a single 900+ line monolithic file.",
  "NO TUTORIAL COMMENTS OR LOG EMOJIS: Let clear names and small functions document the code. Never write obvious line-by-line narrating comments (`// increment counter`, `// save user to database`)—only comment *why* a non-obvious constraint exists. Never inject decorative emojis into runtime logs (`🚀 Server started! 🎉`).",
  "NO ERROR OBFUSCATION, `any` ESCAPES, OR HOLLOW TESTS: Never hide bugs with empty `catch {}` blocks, broad `catch { return null; }` fallbacks, `as any` / `@ts-ignore` silencers, unfinished `TODO: implement` stubs, redundant `if (x) return true; else return false;` boilerplate, or tautological tests (`expect(true).toBe(true)`). Handle real failure modes and test observable behavior.",
];

export const ANTI_SLOP_COPY_RULES: string[] = [
  "WRITE LIKE A REAL HUMAN (ZERO EM-DASH CRUTCHES OR ROBOTIC RHYTHM): Use plain, direct, natural prose with varied sentence lengths (mix short punchy lines with concrete specifics). Do NOT sprinkle em-dashes (`—`) across sentences—use periods, commas, or parentheses instead.",
  'NO AI MARKETING BUZZWORDS: Ban cliché AI vocabulary in all UI copy, READMEs, and docs — never use "delve", "elevate", "seamless", "tapestry", "testament", "pivotal", "underscore", "foster", "meticulous", "showcase", "beacon", "realm", "embark", "unlock your potential", "empower your workflow", "game-changer", "robust", "ever-evolving", "navigating the complexities", "synergy", or "in today\'s fast-paced digital landscape". State plainly what the product actually does.',
  'NO FORMULAIC AI SENTENCE STRUCTURES OR REPETITIVE TRICOLONS: Ban negative-parallelism clichés ("It\'s not just X, it\'s Y", "Not merely X, but Y", "More than just X"), throat-clearing openers ("Whether you\'re a... or a...", "Look no further"), tacked-on `-ing` significance clauses (", showcasing...", ", fostering...", ", underscoring..."), and forcing every paragraph or list into a repetitive Rule-of-Three.',
];

export const ANTI_SLOP_BLENDER_RULES: string[] = [
  "NO MELTED PRIMITIVE / BMESH BLOB SLOP: Never hand-code 'photorealistic' or complex organic subjects (cars, characters, creatures, detailed props) out of stacked `primitive_cube_add` / `primitive_uv_sphere_add` or raw `bmesh` blobs. Check `get_addon_status` and use `generate_3d` / `search_assets` first when available, or be honest upfront about procedural Python limits.",
  "SEPARATE REAL BODY PANELS & SHARP CREASES (NO CONTINUOUS MELTED SPLINE LOFT): Never loft a whole vehicle or complex hard-surface shell as one continuous spline/cross-section + uncreased Subdivision Surface blob (which creates wavy, melted reflections). Split distinct real-world panels (hood, fenders, doors, roof, rear quarters, splitter, diffuser) with crisp `Edge Crease` / `Bevel` + `Weighted Normal` seams, and cut true circular wheel-arch wells with flared lips so tires never clip solid bodywork.",
  "SILHOUETTE & BLUEPRINT GATE BEFORE DETAILS: When modeling a real-world vehicle or hero prop, align front, side, and top reference blueprints first, build ONLY the bare body shell + wheel arches, and visually verify all 4 orthographic views (`front`, `side`, `top`, `3/4`) against the reference silhouette BEFORE modeling interiors, engine bays, or accessories.",
  "CLEAN DENOISED GLASS & HIDDEN VIEWPORT RIGS: Never leave Cycles thin-glass transmission speckled/noisy — use an architectural/automotive glass shader (`Light Path -> Is Shadow Ray` + `Transparent BSDF` mix with glossy clearcoat + `OpenImageDenoise`), recess headlights/intakes behind clear lenses instead of floating strips, and hide all lights, cameras, and empties in final renders.",
  "EXPLICIT FACING-DIRECTION MATH (ZERO BACKWARDS CHAIRS OR COUNTERS): Define ONE explicit local forward axis (`+Y` = front/seat) for every prop helper and compute `rot_z = math.atan2(target_x - x, target_y - y)` (or dot-product check) so every chair faces INWARD toward its table/fire-pit, every kitchen counter/cabinet faces the walkway, and every staircase runs in the exact right direction. Never guess `rot_z` blindly.",
  "ZERO INTERPENETRATION, SLICING RAILINGS, OR DETACHED PARTS (MANDATORY BOUNDING-BOX AUDIT): Run a world-space `bound_box` overlap/clearance check across all furniture, railings, walls, and water volumes. Zero glass fences slicing through loungers, zero furniture clipping into pool water/walls, zero backrests poking through seats (hinge angled parts at the pivot edge, never rotate around the center), zero corner gaps in balustrades, and zero detached or missing legs.",
  "1-TO-1 REFERENCE FIDELITY (ZERO HALLUCINATED OR SWAPPED ZONES): When building from a photo/reference, lock a verified spatial map BEFORE modeling: exact zone placement (kitchen vs. shower vs. outdoor couch), exact stair topology (straight vs. L-turn vs. 180° U-turn half-landing), exact material boundaries (solid concrete parapet vs. glass fence), and exact prop inventory (never invent unrequested TVs or drop key furniture).",
  "NO FLOATING PARTS, JAGGED EDGES, OR INSIDE-OUT NORMALS: Rest every model cleanly on `Z = 0` (or exact deck height) with applied transforms (`Ctrl+A`), bevels/weighted normals instead of jagged primitives, and `recalc_face_normals` / `normals_make_consistent(inside=False)` before export.",
  "NO FLAT PLASTIC SHADING OR VOID LIGHTING: Never leave Principled BSDF at flat default plastic—add roughness/bump/normal micro-detail variation and light the scene with proper 3-point or HDRI/Nishita lighting.",
  "MANDATORY MULTI-ANGLE + CLOSE-UP ZONE VISUAL QA: Wide exterior renders hide backwards chairs, slicing railings, and broken joints. Always inspect BOTH multi-angle `look(mode='angles', shading='rendered')` AND close-up `look` shots of every functional zone (seating/dining, pool edge/loungers, staircase, kitchen/counters, balcony corners) and fix every defect before reporting done.",
];

export const ANTI_SLOP_GAME_RULES: string[] = [
  "NO ASSET SOUP OR PRIMITIVE/BLOB SLOP: Never mix incompatible art styles (photorealistic scanned rocks next to low-poly trees next to clay-like bloated AI meshes or raw Roblox `Part`/snowman-ball primitives). Keep one cohesive art direction with real asset sourcing/generation or clean hard-surface topology + baked PBR maps.",
  "NO DEFAULT BLOOM/GLOW OR 'NOT LIVED-IN' VOIDS: Never crank HDR Bloom, saturation, vignette, or blue-orange LUTs to hide weak geometry; use motivated physical lighting (golden-hour sun angle, `LightingStyle = Realistic` / Future, `Atmosphere` density `0.3–0.4` + `StartDistance`), varied asymmetric prop placement (never 20 identical crates in a row), and horizon terrain/water/cliffs so the world never looks like flat rectangular islands floating in a void.",
  "NO FLOATING PROPS, INSIDE-OUT NORMALS, OR DEBUG CLUTTER: Raycast-ground and sink every tree/rock/building 15%–25% into slopes, recalculate outward face normals (`recalc_face_normals`) before export (no relying on `DoubleSided`), and hide physics constraint/attachment debug lines in play mode.",
  "NO AI GAME-UI CLICHÉS, COLORED-BRICK SIGNS, OR FAKE PLAYTESTS: Avoid nested dark-gray glowing HUD boxes, raw `#000`/`#fff` rectangles, overused `Cinzel` fantasy fonts, and flat colored-brick `SurfaceGui` signs—style HUDs with `UICorner`, `UIStroke`, `UIGradient`, `CanvasGroup` fades, `PixelsPerStud` sizing, and `TweenService` motion. Add real game-feel juice (hitstop, spring recoil, bullet/hit trails, semitone combo pitch, particle bursts) and actively test `W/A/S/D` movement/steering directions (`A`=left, `D`=right), camera feel, and close-up + wide screenshots—never claim 'verified' from '0 console errors' alone.",
];

export const ANTI_SLOP_VIDEO_RULES: string[] = [
  "NO ROBOTIC LINEAR MOTION OR FLOATING ANCHORS: Never animate elements with stiff linear tweens or drifting anchor points—use spring/cubic-bezier easing with deliberate anticipation, follow-through, and locked spatial grid discipline.",
  "NO UNREADABLE FLASH PACING OR CLUTTERED HIERARCHY: Give on-screen text a real human reading linger beat (never cut text the exact millisecond audio stops), keep ONE clear visual focal point per scene, and never cram random glowing pills/shapes into negative space.",
  "NO WALL-TO-WALL FATIGUING SFX OR STOCK GLOSS: Use selective, purposeful audio cues with clean fades (never a loud whoosh/pop on every frame change), avoid hyper-saturated plastic stock-video gloss, and visually inspect extracted `.mp4` keyframes.",
];

export const ANTI_SLOP_IMAGE_RULES: string[] = [
  "NO PLASTIC WAXY TEXTURES OR UNCANNY STUDIO GLOW: Avoid over-smoothed airbrushed surfaces lacking micro-grain/imperfections and avoid fake soft-box rim lights in dark scenes—ground lighting in real physical light sources and natural optical depth.",
  "NO 'MORE IS MORE' OVER-DETAILING OR GARBLED TEXT: Preserve intentional negative space and a single clear focal point instead of cramming meaningless clutter into every corner; never let diffusion models hallucinate gibberish text—render real typography programmatically with crisp bundled fonts at 2x resolution.",
];

export const ANTI_SLOP_BACKEND_RULES: string[] = [
  "NO MONOLITHIC ROUTE DUMPS OR DIRECT-CLIENT DB BYPASSES: Separate routing, validation, business logic, and data access cleanly—never wire frontend clients directly to raw database tables without server-side validation and Row-Level Security (RLS).",
  "NO UNINDEXED FOREIGN KEYS OR INCONSISTENT PATTERNS: Add proper foreign keys, migrations, and indexes matching real queries, eliminate N+1 loops, and keep error handling/auth consistent across every endpoint.",
];

export const ANTI_SLOP_MOBILE_RULES: string[] = [
  "NO 'SHRUNK DESKTOP LANDING PAGE' ILLUSION: Never ship flashy desktop components that clip on 375px screens, get covered by the software keyboard, ignore `SafeAreaView` notches, break offline/slow-network states, or store auth tokens in unencrypted `AsyncStorage`.",
];

export const ANTI_SLOP_FUNCTIONALITY_RULES: string[] = [
  "NO FAKE FRONTEND-ONLY 'DEMO' LOGIC (FUNCTIONAL AI SLOP): Unless the user explicitly asked for a static UI mockup, NEVER fake a working website by hardcoding data arrays and returning a fake `Math.random()` order/booking/confirmation ID or a fake `setTimeout('Success!')` toast that discards the user's submission. Wire real backend API endpoints (`GET`/`POST`/`PATCH`/`DELETE`), server-side validation, and real persistent storage (e.g., SQLite or Postgres) so data actually saves and survives server/page reloads.",
];

interface PlaceboRule {
  id: string;
  regex: RegExp;
  phrase: string;
  engineeringMeaning: string;
  triggersTriageQuestion?: boolean;
}

const PLACEBO_RULES: PlaceboRule[] = [
  {
    id: "make_no_mistakes",
    regex: /\b(make\s+no\s+mistakes?|don'?t\s+(make\s+any\s+mistakes?|mess\s+up|break\s+anything|hallucinate)|zero\s+(bugs?|errors?|mistakes?)|be\s+100%\s+accurate|no\s+bugs?)\b/i,
    phrase: "make no mistakes / zero bugs (placebo phrase)",
    engineeringMeaning:
      "LLMs have no 'careless mode' toggle. Replace with concrete verification: read actual source files before editing, never guess APIs or asset IDs, run real typecheck/lint/test/build/runtime checks, cite exact command output, and STOP to ask on genuine ambiguity.",
  },
  {
    id: "make_100x_better",
    regex: /\b(make\s+it\s+(\d+x|way|much|a\s+lot|so\s+much)\s+better|level\s+it\s+up|10x\s+better|100x\s+better|make\s+it\s+(amazing|insane|god[- ]?tier|perfect|next\s+level)|improve\s+(this|it|everything))\b/i,
    phrase: "make it 10x / 100x better / improve it (undefined quality metric)",
    engineeringMeaning:
      "Define concrete improvement axes before editing (visual polish, UX flow, performance, bug fixes, or architecture) instead of adding bloat or flowery filler. Inspect the current implementation first and target specific measurable weaknesses.",
    triggersTriageQuestion: true,
  },
  {
    id: "no_ai_slop",
    regex: /\b(no\s+ai\s+slop|not\s+(like\s+)?ai\s+slop|don'?t\s+make\s+it\s+(look\s+like\s+)?(ai\s+)?slop|anti[- ]?slop|human[- ]?made|doesn'?t\s+look\s+ai[- ]?generated|not\s+generic\s+ai)\b/i,
    phrase: "no AI slop / human-made quality",
    engineeringMeaning:
      "Enforce the domain-specific Anti-AI-Slop Guardrails below (tailored to Web/UI, 3D/Game, Video, Image, Mobile, or Backend/Code) so the output reflects real human craft and intent instead of statistical template defaults.",
  },
  {
    id: "act_as_expert",
    regex: /\b(act\s+as\s+a(n)?\s+(10x|senior|world[- ]?class|expert|genius)|you\s+are\s+a(n)?\s+(world[- ]?class|10x|expert))\b/i,
    phrase: "act as a world-class / 10x expert (vibe-only persona)",
    engineeringMeaning:
      "Skip persona hype and enforce concrete senior-dev discipline: inspect existing architecture first, handle real edge cases, keep changes minimal and well-typed, and verify with objective tests/runtime checks.",
  },
  {
    id: "make_it_pop",
    regex: /\b(make\s+it\s+(pop|sleek|aesthetic|clean|modern|stunning|gorgeous|viral)|look\s+(professional|premium|expensive))\b/i,
    phrase: "make it pop / sleek / modern / premium",
    engineeringMeaning:
      "Commit to an authentic visual direction with a cohesive 2–3 color palette, distinct typographic hierarchy, purposeful whitespace, responsive layouts, and complete interactive states—avoiding generic AI templates.",
  },
  {
    id: "production_ready",
    regex: /\b(production[- ]?ready|enterprise[- ]?grade|best\s+practices|industry\s+standard|scalable)\b/i,
    phrase: "production-ready / enterprise-grade / best practices",
    engineeringMeaning:
      "Enforce strict types, input validation, proper error handling (no silent catches), env-based secrets (never hardcoded), automated tests, and passing build/lint—without adding premature enterprise boilerplate (YAGNI).",
  },
  {
    id: "just_work",
    regex: /\b(just\s+(make\s+it\s+)?work|fix\s+everything|think\s+hard|try\s+really\s+hard|do\s+your\s+best)\b/i,
    phrase: "just make it work / think hard / fix everything",
    engineeringMeaning:
      "Reproduce or trace the exact root cause first, apply minimal targeted fixes without silencing errors, and verify the real end-to-end flow with observed command/runtime evidence.",
  },
];

export function detectPlaceboPhrases(prompt: string): PlaceboMatch[] {
  const matches: PlaceboMatch[] = [];
  for (const rule of PLACEBO_RULES) {
    if (rule.regex.test(prompt)) {
      matches.push({
        id: rule.id,
        phrase: rule.phrase,
        engineeringMeaning: rule.engineeringMeaning,
        triggersTriageQuestion: rule.triggersTriageQuestion,
      });
    }
  }
  return matches;
}

export function getAntiSlopChecklist(archetype: Archetype, explicitAntiSlop: boolean, platform?: string): string[] {
  const rules: string[] = [];

  if (archetype === "game") {
    if (platform === "blender") {
      rules.push(...ANTI_SLOP_BLENDER_RULES, ...ANTI_SLOP_CODE_RULES);
      return rules;
    }
    rules.push(...ANTI_SLOP_GAME_RULES, ...ANTI_SLOP_CODE_RULES);
    return rules;
  }

  if (archetype === "video") {
    rules.push(...ANTI_SLOP_VIDEO_RULES, ...ANTI_SLOP_COPY_RULES, ...ANTI_SLOP_CODE_RULES);
    return rules;
  }

  if (archetype === "image") {
    rules.push(...ANTI_SLOP_IMAGE_RULES, ...ANTI_SLOP_COPY_RULES, ...ANTI_SLOP_CODE_RULES);
    return rules;
  }

  if (archetype === "mobile") {
    rules.push(...ANTI_SLOP_MOBILE_RULES, ...ANTI_SLOP_VISUAL_RULES, ...ANTI_SLOP_COPY_RULES, ...ANTI_SLOP_CODE_RULES);
    return rules;
  }

  if (["api", "database", "security", "saas", "devops", "ai_agent", "automation"].includes(archetype)) {
    rules.push(...ANTI_SLOP_BACKEND_RULES);
    if (archetype === "saas") {
      rules.push(...ANTI_SLOP_VISUAL_RULES, ...ANTI_SLOP_FUNCTIONALITY_RULES, ...ANTI_SLOP_COPY_RULES);
    }
    rules.push(...ANTI_SLOP_CODE_RULES);
    return rules;
  }

  const isWebOrAppUi = ["ui", "greenfield"].includes(archetype);
  if (isWebOrAppUi || (explicitAntiSlop && archetype === "feature")) {
    rules.push(...ANTI_SLOP_VISUAL_RULES, ...ANTI_SLOP_FUNCTIONALITY_RULES, ...ANTI_SLOP_COPY_RULES);
  }

  rules.push(...ANTI_SLOP_CODE_RULES);
  return rules;
}
