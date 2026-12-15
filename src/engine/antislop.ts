import type { Archetype, BuzzwordTranslation } from "../types.js";

export interface PlaceboMatch extends BuzzwordTranslation {
  id: string;
  triggersTriageQuestion?: boolean;
}

export const ANTI_SLOP_VISUAL_RULES: string[] = [
  "THE LOGO SWAP TEST (ROOT DEFINITION OF AI SLOP): AI slop is generic template assembly—if you could swap the logo and 3 nouns and the exact same layout would work for a SaaS app, a dentist, or a ramen shop, it is AI slop. Design from the specific subject matter, not a statistical average template.",
  "COMMIT TO A POSITIVE NON-TEMPLATE HERO BLUEPRINT FIRST (BEFORE WRITING HTML/CSS): Explicitly choose ONE of these human editorial hero structures instead of the AI 50/50 split (`Left: kicker + H1 + paragraph + 2 buttons + 3-stat strip | Right: photo`): (A) Full-Bleed 100vh Photographic Cover with bold typography anchored in one corner and 1 quiet link; (B) Print Magazine Masthead spanning 100% width across the top with an asymmetric photo grid underneath; or (C) Product-First Interactive Canvas that puts the actual working menu/app/tool right at the top.",
  "ZERO AI MICRO-CLICHÉS: Never put a decorative kicker/eyebrow element above `<h1>` (in ANY language), never add a navbar status-dot pill (`● LIVE / OPEN`), never stack a horizontal 3-or-4-column mini-stat strip under hero buttons, never nest cards inside cards, and never default to 2 side-by-side CTA buttons when 1 clear action is stronger.",
  "INTENTIONAL TYPOGRAPHY, COLOR & HIERARCHY: Pair expressive display + body typography (never default Inter/Roboto everywhere), avoid pure `#000000`/`#ffffff` extremes in favor of tinted neutrals (OKLCH) with a <=10% accent budget, keep sequential headings (`h1 → h2 → h3`), and prefer real photography or working UI over fake nested CSS mockups.",
];

export const ANTI_SLOP_CODE_RULES: string[] = [
  "NO TUTORIAL COMMENTS OR LOG EMOJIS: Never write obvious line-by-line comments (`// increment counter`) or inject random emojis into console logs/comments (`🚀 Server started! 🎉`).",
  "NO PREMATURE OVER-ENGINEERING: Do not invent unnecessary factory classes, redundant wrappers, or 50-line helpers for what native language/repo utilities already solve.",
  "NO HOLLOW TESTS OR FAKE STUBS: Never write meaningless assertions (`expect(true).toBe(true)`) or silent empty `catch {}` blocks—test real behavior and match the repo's existing patterns.",
];

export const ANTI_SLOP_COPY_RULES: string[] = [
  'NO AI MARKETING BUZZWORDS: Ban cliché filler words and openings in UI copy/docs — never use "delve", "elevate", "seamless", "tapestry", "unlock your potential", "empower your workflow", "game-changer", "robust", "in today\'s fast-paced digital landscape", or "testament to". Write crisp, concrete, human copy.',
];

export const ANTI_SLOP_GAME_RULES: string[] = [
  "NO PRIMITIVE-SHAPE OR MELTED-BLOB GAME SLOP: Never pass off boxy Roblox `Part` vehicles, stacked green `Ball` snowman trees, or melted Python `bmesh` blobs as 'realistic' 3D models—use real asset sourcing/generation or honest hard-surface topology + baked PBR maps.",
  "NO FLOATING PROPS OR VOID-STRIP MAPS: Every tree, rock, building, and sign must be raycast-grounded and sunk 15%–25% into slopes, surrounded by horizon terrain/atmosphere so the map never floats in an empty blue void.",
  "NO INSIDE-OUT NORMALS OR DEBUG CLUTTER: Recalculate outward face normals before every mesh export (no relying on `DoubleSided`), hide physics constraint/attachment debug lines in play mode, and pad every `SurfaceGui` so text never clips.",
  "NO FAKE PLAYTEST VERIFICATION: Never claim 'verified' from '0 console errors' alone—actively test `W/A/S/D` movement/steering directions (`A`=left, `D`=right), camera framing, and close-up + wide screenshots.",
];

export const ANTI_SLOP_MEDIA_RULES: string[] = [
  "NO POWERPOINT OR LINEAR-TWEEN MEDIA SLOP: Never render programmatic videos as static slides with stiff linear motion—use spring/bezier easing, deliberate scene pacing, safe margins, and extract real rendered frames for visual QA.",
  "NO GENERIC AI GRAPHICS CLICHÉS: Avoid plastic over-saturated cyan/magenta neon lighting, default system fonts, overlapping/clipped titles, or blurry low-DPI rasters.",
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
      "Enforce the Anti-AI-Slop Guardrails: ban purple/indigo neon gradients, 3-card icon-chip grids, AI copy clichés ('delve/elevate/seamless/unlock'), tutorial comments, log emojis, premature abstractions, and hollow tests.",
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
      "Use a cohesive 2–3 color palette with real contrast (no default Tailwind indigo gradients), distinct typographic hierarchy, purposeful whitespace, responsive desktop+mobile layouts, and complete hover/focus/loading/empty/error states.",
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

export function getAntiSlopChecklist(archetype: Archetype, explicitAntiSlop: boolean): string[] {
  const rules: string[] = [];

  if (archetype === "game") {
    rules.push(...ANTI_SLOP_GAME_RULES);
    rules.push(...ANTI_SLOP_CODE_RULES);
    return rules;
  }

  if (archetype === "video" || archetype === "image") {
    rules.push(...ANTI_SLOP_MEDIA_RULES);
    rules.push(...ANTI_SLOP_COPY_RULES);
    rules.push(...ANTI_SLOP_CODE_RULES);
    return rules;
  }

  const isWebOrAppUi = ["ui", "greenfield", "mobile", "saas"].includes(archetype);
  if (isWebOrAppUi || (explicitAntiSlop && archetype === "feature")) {
    rules.push(...ANTI_SLOP_VISUAL_RULES);
    rules.push(...ANTI_SLOP_COPY_RULES);
  }

  // Code anti-slop rules apply to every coding/engineering archetype
  rules.push(...ANTI_SLOP_CODE_RULES);

  return rules;
}
