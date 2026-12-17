import fs from "node:fs";
import path from "node:path";
import { isPathWithinAllowedRoots, isSecretFile, isSensitiveDirectory } from "./workspace.js";

export type SlopSeverity = "P1" | "P2" | "P3";
export type SlopCategory = "visual" | "copy" | "code" | "accessibility" | "security";

export interface SlopFinding {
  id: string;
  severity: SlopSeverity;
  category: SlopCategory;
  file: string;
  line: number;
  snippet: string;
  message: string;
  fix: string;
}

export interface SlopAuditReport {
  scannedFiles: number;
  slopScore: number; // 0 = spotless, 100 = peak AI slop
  grade: "Clean" | "Minor Slop" | "Noticeable AI Slop" | "Peak AI Slop";
  findings: SlopFinding[];
  durationMs: number;
  notes: string[];
}

const AUDIT_EXTENSIONS = new Set([
  ".html",
  ".htm",
  ".css",
  ".scss",
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  ".vue",
  ".svelte",
  ".astro",
  ".py",
  ".md",
]);

const IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  ".next",
  ".nuxt",
  "coverage",
  ".cache",
  ".turbo",
]);

const MAX_FILES = 150;
const MAX_FILE_BYTES = 128 * 1024;
const MAX_FINDINGS = 60;

interface SlopRule {
  id: string;
  severity: SlopSeverity;
  category: SlopCategory;
  extensions?: Set<string>;
  regex: RegExp;
  message: string;
  fix: string;
  penalty: number;
}

const UI_EXTS = new Set([".html", ".htm", ".css", ".scss", ".jsx", ".tsx", ".vue", ".svelte", ".astro"]);
const CODE_EXTS = new Set([".js", ".jsx", ".ts", ".tsx", ".vue", ".svelte"]);
const COPY_EXTS = new Set([...UI_EXTS, ".md"]);

const SLOP_RULES: SlopRule[] = [
  {
    id: "purple_neon_gradient",
    severity: "P2",
    category: "visual",
    extensions: UI_EXTS,
    regex: /(from-(indigo|purple|violet)-\d{3}.*(to|via)-(purple|cyan|pink|blue|fuchsia)-\d{3}|linear-gradient\([^)]*(#6366f1|#8b5cf6|#a855f7)[^)]*(#a855f7|#06b6d4|#22d3ee|#c084fc))/i,
    message: "Default AI purple/indigo-to-cyan neon gradient detected.",
    fix: "Use a restrained, intentional 2–3 color palette with tinted neutrals (OKLCH) and <=10% accent color.",
    penalty: 12,
  },
  {
    id: "ai_marketing_buzzwords",
    severity: "P2",
    category: "copy",
    regex: /\b(delve\s+into|elevate\s+your|unlock\s+your\s+(true\s+)?potential|empower\s+your\s+workflow|in\s+today'?s\s+fast[- ]paced|digital\s+landscape|rich\s+tapestry|true\s+testament\s+to|next[- ]generation\s+synergy|game[- ]changer|pivotal\s+role|meticulously\s+crafted|ever[- ]evolving|navigating\s+the\s+complexities|whether\s+you'?re\s+a\b.{3,40}\bor\s+a\b|look\s+no\s+further|foster\s+a\s+culture|seamlessly\s+integrat(e|es|ing)|beacon\s+of|realm\s+of)\b/i,
    message: "Telltale AI marketing buzzword / cliché copy detected.",
    fix: "Rewrite in plain, concrete human language describing what the product actually does.",
    penalty: 10,
  },
  {
    id: "ai_negative_parallelism",
    severity: "P2",
    category: "copy",
    extensions: COPY_EXTS,
    regex: /\b(it'?s\s+not\s+just|not\s+just\s+a\b|not\s+merely\b|more\s+than\s+just\s+a\b)[^.!?\n]{2,60}([,;—-]\s*(it'?s|but\s+(also\s+)?))/i,
    message: "Formulaic AI negative-parallelism cliché (`It's not just X, it's Y`) detected.",
    fix: "State directly what the product or feature actually is without rhetorical pivots.",
    penalty: 10,
  },
  {
    id: "ai_participle_padding",
    severity: "P3",
    category: "copy",
    extensions: COPY_EXTS,
    regex: /,\s+(showcasing|underscoring|fostering|marking\s+a\s+pivotal|ensuring\s+seamless|thereby\s+transforming)\b/i,
    message: "Tacked-on AI `-ing` participle clause inflating significance.",
    fix: "Cut the trailing `-ing` clause or replace with a short concrete fact.",
    penalty: 6,
  },
  {
    id: "code_todo_stub",
    severity: "P1",
    category: "code",
    extensions: CODE_EXTS,
    regex: /(throw\s+new\s+Error\(\s*['"`]Not\s+implemented['"`]\s*\)|\/\/\s*TODO:\s*(implement|add\s+real|replace\s+with\s+real|wire\s+up|connect\s+to\s+(backend|db|api)))/i,
    message: "Unfinished stub (`Not implemented` / `TODO: implement`) left in code.",
    fix: "Finish the real implementation or remove the dead stub before reporting done.",
    penalty: 14,
  },
  {
    id: "code_narrating_comment",
    severity: "P3",
    category: "code",
    extensions: CODE_EXTS,
    regex: /\/\/\s*(increment|decrement|initialize|define|declare|loop\s+through|iterate\s+over)\s+(the\s+)?(counter|variable|state|array|list|index|value)\b/i,
    message: "Obvious tutorial-style narrating comment detected.",
    fix: "Remove comments that merely restate syntax; comment only non-obvious why.",
    penalty: 5,
  },
  {
    id: "code_redundant_boolean_return",
    severity: "P3",
    category: "code",
    extensions: CODE_EXTS,
    regex: /if\s*\([^)]+\)\s*\{\s*return\s+(true|false);\s*\}\s*else\s*\{\s*return\s+(false|true);\s*\}/,
    message: "Verbose AI `if (cond) return true; else return false;` boolean wrapper detected.",
    fix: "Return the boolean expression directly (e.g., `return Boolean(cond);`).",
    penalty: 5,
  },
  {
    id: "secret_hardcoded_key",
    severity: "P1",
    category: "security",
    extensions: CODE_EXTS,
    regex: /(['"`])(sk_live_|sk-proj-|AIzaSy[0-9A-Za-z_-]{20,}|ghp_[0-9A-Za-z]{20,}|xoxb-[0-9A-Za-z-]{20,})[^'"`\s]*\1/,
    message: "Hardcoded API key or secret token detected in source code.",
    fix: "Move all secrets to environment variables (`process.env.*`) and add a `.env.example` placeholder.",
    penalty: 20,
  },
  {
    id: "security_sql_interpolation",
    severity: "P1",
    category: "security",
    extensions: CODE_EXTS,
    regex: /`[^`]*\b(SELECT|INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM)\b[^`]*\$\{/i,
    message: "String-interpolated SQL query detected (SQL injection risk).",
    fix: "Use parameterized queries (`?` / `$1` placeholders) or typed ORM query builders.",
    penalty: 16,
  },
  {
    id: "security_raw_html_xss",
    severity: "P1",
    category: "security",
    extensions: CODE_EXTS,
    regex: /(dangerouslySetInnerHTML\s*=\s*\{\s*\{\s*__html\s*:|\.innerHTML\s*=\s*(`[^`]*\$\{|[a-zA-Z_$][\w.]*\s*\+))/,
    message: "Raw HTML injection (`dangerouslySetInnerHTML` / interpolated `.innerHTML`) detected (XSS risk).",
    fix: "Use `textContent` / JSX text binding or sanitize untrusted HTML with DOMPurify.",
    penalty: 14,
  },
  {
    id: "a11y_clickable_div_span",
    severity: "P2",
    category: "accessibility",
    extensions: new Set([".jsx", ".tsx", ".vue", ".svelte"]),
    regex: /<(div|span)\b(?![^>]*\b(role|tabIndex|tabindex)\b)[^>]*\bonClick\s*=/i,
    message: "Clickable `<div>` or `<span>` without `role=\"button\"` or `tabIndex` (inaccessible to keyboard users).",
    fix: "Use a semantic `<button type=\"button\">` or add `role=\"button\"` + `tabIndex={0}` + keyboard handler.",
    penalty: 8,
  },
  {
    id: "a11y_missing_img_alt",
    severity: "P2",
    category: "accessibility",
    extensions: UI_EXTS,
    regex: /<img\b(?![^>]*\balt\s*=)[^>]*>/i,
    message: "`<img>` element missing `alt` attribute.",
    fix: "Add descriptive `alt=\"...\"` text (or `alt=\"\"` if purely decorative).",
    penalty: 8,
  },
  {
    id: "visual_placeholder_image_url",
    severity: "P2",
    category: "visual",
    extensions: new Set([...UI_EXTS, ...CODE_EXTS]),
    regex: /https?:\/\/(via\.placeholder\.com|picsum\.photos|source\.unsplash\.com\/random)/i,
    message: "Generic placeholder image service URL left in UI code.",
    fix: "Replace with real local assets or subject-specific media.",
    penalty: 10,
  },
  {
    id: "code_lint_ts_suppression",
    severity: "P2",
    category: "code",
    extensions: CODE_EXTS,
    regex: /(\/\/\s*@ts-(ignore|nocheck)|\/\*\s*eslint-disable\b|\/\/\s*eslint-disable-next-line\b)/,
    message: "TypeScript or ESLint suppression comment hides real type/lint errors.",
    fix: "Fix the underlying type or lint issue instead of suppressing the checker.",
    penalty: 8,
  },
  {
    id: "copy_ai_opener_filler",
    severity: "P2",
    category: "copy",
    extensions: COPY_EXTS,
    regex: /\b(in\s+conclusion\b,?|it\s+is\s+worth\s+noting\s+that\b|as\s+an\s+ai\s+(language\s+)?model\b|it'?s\s+important\s+to\s+remember\s+that\b)/i,
    message: "Robotic AI transition/filler phrase detected in copy.",
    fix: "Delete the throat-clearing phrase and state the point directly.",
    penalty: 8,
  },
  {
    id: "fake_placeholder_social_proof",
    severity: "P1",
    category: "copy",
    extensions: UI_EXTS,
    regex: /\b(lorem\s+ipsum|acme\s*corp|techflow|innovatex|synergylab|quantumai|sarah\s+j\.,?\s*ceo|john\s+doe)\b/i,
    message: "Fake AI placeholder company/testimonial or Lorem Ipsum detected.",
    fix: "Replace with real product copy, real metrics, or remove fabricated social proof completely.",
    penalty: 14,
  },
  {
    id: "emoji_in_code_logs",
    severity: "P3",
    category: "code",
    extensions: CODE_EXTS,
    regex: /(console\.(log|info|warn|error)|logger\.(info|warn|error))\([^)]*[🚀✨🎉🔥⚡💡✅❌]/u,
    message: "Tutorial-style emoji injected into application log output.",
    fix: "Keep runtime logs clean, structured, and free of decorative emojis.",
    penalty: 6,
  },
  {
    id: "empty_catch_block",
    severity: "P1",
    category: "code",
    extensions: CODE_EXTS,
    regex: /\bcatch\s*(\([^)]*\))?\s*\{\s*\}/,
    message: "Silent empty catch block swallows errors.",
    fix: "Handle, surface, or log the error explicitly (or document why ignoring it is intentional).",
    penalty: 12,
  },
  {
    id: "hollow_test_assertion",
    severity: "P1",
    category: "code",
    extensions: CODE_EXTS,
    regex: /expect\(\s*(true|false|1|null)\s*\)\.(toBe|toEqual)\(\s*\1\s*\)/,
    message: "Hollow tautological test assertion proves nothing.",
    fix: "Assert real observable behavior, return values, or state changes.",
    penalty: 14,
  },
  {
    id: "typescript_any_escape",
    severity: "P2",
    category: "code",
    extensions: new Set([".ts", ".tsx"]),
    regex: /(:\s*any\b|\bas\s+any\b)/,
    message: "TypeScript `any` escape hatch weakens type safety.",
    fix: "Replace with `unknown` + narrowing or an explicit interface/type.",
    penalty: 6,
  },
  {
    id: "fake_random_confirmation_id",
    severity: "P1",
    category: "code",
    extensions: CODE_EXTS,
    regex: /\b(order|booking|reservation|confirm(ation)?|ref(erence)?|ticket|invoice|receipt)[A-Za-z0-9_]*(Id|Num(ber)?|Code|Ref)?\s*[:=][^;\n]*Math\.random\(/i,
    message: "Fake client-side `Math.random()` order/booking/confirmation ID detected (functional AI slop).",
    fix: "Persist submissions through a real backend API + database and return the real server-generated record ID.",
    penalty: 14,
  },
  {
    id: "fake_simulated_submission",
    severity: "P2",
    category: "code",
    extensions: CODE_EXTS,
    regex: /(\/\/\s*(simulate[ds]?|fake|mock)\s+(api|backend|server|checkout|order|booking|reservation|submit|submission|request|network|delay|payment)|['"`](simulated|fake|mock)\s+(order|booking|reservation|checkout|payment)\b)/i,
    message: "Simulated/mock frontend submission detected instead of a real backend API call.",
    fix: "Wire forms and interactive actions to a real backend endpoint with server-side validation and persistent storage.",
    penalty: 10,
  },
  {
    id: "default_inter_only_font",
    severity: "P3",
    category: "visual",
    extensions: UI_EXTS,
    regex: /font-family\s*:\s*['"]?Inter['"]?\s*(,\s*(-apple-system|BlinkMacSystemFont|sans-serif))+/i,
    message: "Default Inter-only font stack (classic AI UI tell when used without intentional pairing).",
    fix: "Pair a distinct display/editorial font or deliberate typography scale suited to the brand.",
    penalty: 5,
  },
  {
    id: "ai_eyebrow_kicker",
    severity: "P2",
    category: "visual",
    extensions: UI_EXTS,
    regex: /(class(Name)?\s*=\s*["'][^"']*\b(kicker|eyebrow|hero-kicker|hero-eyebrow|overline|mono-meta)\b[^"']*["']|<(p|span|div)\b[^>]*>\s*[A-Za-z0-9][A-Za-z0-9\s-]{2,28}\s*(·|•|&middot;|&bull;)\s*[A-Za-z0-9][A-Za-z0-9\s&-]{2,28}\s*<\/(p|span|div)>)/,
    message: "Cliché AI eyebrow/kicker label (e.g., `LABEL · 2026` / `mono-meta`) detected above headings.",
    fix: "Remove the boilerplate uppercase kicker/eyebrow and let the primary headline and layout carry the hierarchy.",
    penalty: 10,
  },
  {
    id: "italic_accent_headline",
    severity: "P3",
    category: "visual",
    extensions: UI_EXTS,
    regex: /<h1\b[^>]*>[^<]*<(em|i)\b/i,
    message: "Tasteful-AI cliché: italic accent word(s) inside `<h1>`.",
    fix: "Use clean, confident headline typography without the repetitive serif-with-italic-accent trope.",
    penalty: 6,
  },
  {
    id: "status_dot_pill",
    severity: "P2",
    category: "visual",
    extensions: UI_EXTS,
    regex: /class(Name)?\s*=\s*["'][^"']*\b(status-dot|live-dot|pulse-dot|status-pill|live-pill|status-badge|animate-pulse)\b[^"']*["']/i,
    message: "Cliché AI live status-dot pill (e.g. `● OPEN / PREP / LIVE`) detected.",
    fix: "Replace pulsing status-dot pills with plain, honest typography integrated naturally into the layout.",
    penalty: 8,
  },
  {
    id: "hero_stat_strip",
    severity: "P2",
    category: "visual",
    extensions: UI_EXTS,
    regex: /class(Name)?\s*=\s*["'][^"']*\b(hero-stats|hero-meta|hero-metrics|stat-strip|stats-row|metrics-row|meta-strip)\b[^"']*["']/i,
    message: "Cliché AI 3-or-4-column mini-stat strip detected inside the hero section.",
    fix: "Remove the boilerplate hero metadata strip; weave real details naturally into the content or product UI.",
    penalty: 10,
  },
  {
    id: "pure_bw_extremes",
    severity: "P3",
    category: "visual",
    extensions: new Set([".css", ".scss"]),
    regex: /background(-color)?\s*:\s*(#000000|#000\b|#ffffff|#fff\b)\s*;/i,
    message: "Raw un-tinted `#000`/`#fff` background detected (per Impeccable craft rules, prefer tinted neutrals).",
    fix: "Use subtle warm or cool tinted neutrals (or OKLCH) for richer, more natural surface depth.",
    penalty: 4,
  },
  {
    id: "glassmorphism_blur_overuse",
    severity: "P3",
    category: "visual",
    extensions: UI_EXTS,
    regex: /(backdrop-filter\s*:\s*blur\(|backdrop-blur-(md|lg|xl))/,
    message: "Frosted glassmorphism (`backdrop-blur`) detected — watch out for generic AI card overuse.",
    fix: "Use crisp surfaces, subtle tonal contrast, and real hierarchy instead of blurring every card.",
    penalty: 4,
  },
];

function checkStructuralHeroSlop(content: string, relFile: string, findings: SlopFinding[]): number {
  let penalty = 0;
  // Detect ANY short <p>/<span>/<div> immediately preceding <h1> (catches kickers in any language or class name)
  const preH1Kicker = /<(p|span|div)\b[^>]*>([^<]{2,60})<\/\1>\s*<h1\b/i.exec(content);
  if (preH1Kicker && !findings.some((f) => f.id === "ai_eyebrow_kicker" && f.file === relFile)) {
    const beforeMatch = content.slice(0, preH1Kicker.index);
    const lineNum = beforeMatch.split(/\r?\n/).length;
    findings.push({
      id: "ai_eyebrow_kicker",
      severity: "P2",
      category: "visual",
      file: relFile,
      line: lineNum,
      snippet: preH1Kicker[0].replace(/\s+/g, " ").slice(0, 120),
      message: "Structural AI kicker/eyebrow element detected immediately above `<h1>`.",
      fix: "Remove the decorative kicker above `<h1>` and let the headline and layout composition lead directly.",
    });
    penalty += 10;
  }

  // Detect side-by-side dual CTA button pair inside hero-actions / hero-cta
  const dualCta = /class(Name)?\s*=\s*["'][^"']*\b(hero-actions|hero-cta|hero-buttons)\b[^"']*["'][^>]*>[\s\S]{0,400}<(a|button)\b[\s\S]{0,250}<(a|button)\b/i.exec(
    content
  );
  if (dualCta) {
    const lineNum = content.slice(0, dualCta.index).split(/\r?\n/).length;
    findings.push({
      id: "dual_cta_hero",
      severity: "P3",
      category: "visual",
      file: relFile,
      line: lineNum,
      snippet: "Two side-by-side CTA buttons inside hero actions",
      message: "Default AI dual-button hero pattern (`Primary CTA + Secondary CTA` side-by-side).",
      fix: "Commit to one clear primary action (or an integrated interactive element) instead of the default 2-button pair.",
    });
    penalty += 6;
  }

  // Detect cards nested inside cards
  const nestedCard = /class(Name)?\s*=\s*["'][^"']*\bcard\b[^"']*["'][^>]*>[\s\S]{0,500}class(Name)?\s*=\s*["'][^"']*\bcard\b[^"']*["']/i.exec(
    content
  );
  if (nestedCard) {
    const lineNum = content.slice(0, nestedCard.index).split(/\r?\n/).length;
    findings.push({
      id: "nested_cards",
      severity: "P2",
      category: "visual",
      file: relFile,
      line: lineNum,
      snippet: "Card container nested inside another card container",
      message: "Nested card-inside-card anti-pattern detected.",
      fix: "Flatten the layout using spacing, typography, and subtle dividers instead of boxing cards inside cards.",
    });
    penalty += 10;
  }

  return penalty;
}

function checkSkippedHeadings(content: string, relFile: string, findings: SlopFinding[]): number {
  const levels = Array.from(content.matchAll(/<h([1-6])\b/gi)).map((m) => Number(m[1]));
  let penalty = 0;
  for (let i = 1; i < levels.length; i++) {
    if (levels[i] > levels[i - 1] + 1) {
      findings.push({
        id: "skipped_heading_level",
        severity: "P2",
        category: "accessibility",
        file: relFile,
        line: 1,
        snippet: `<h${levels[i - 1]}> → <h${levels[i]}>`,
        message: `Skipped heading level from <h${levels[i - 1]}> directly to <h${levels[i]}>.`,
        fix: "Keep semantic heading hierarchy sequential (h1 → h2 → h3) for accessibility and visual rhythm.",
      });
      penalty += 8;
      break;
    }
  }
  return penalty;
}

function checkBlenderPythonSlop(content: string, relFile: string, findings: SlopFinding[]): number {
  if (!/\b(import\s+bpy|from\s+bpy\b|import\s+bmesh|from\s+bmesh\b)/.test(content)) {
    return 0;
  }

  let penalty = 0;

  // 1. Primitive soup: >= 6 raw primitive_*_add calls without importing real assets or using bevel/subsurf
  const primitiveMatches = content.match(/bpy\.ops\.mesh\.primitive_(cube|uv_sphere|ico_sphere|cylinder|cone|torus)_add/g);
  const hasRealImportOrRefine =
    /\b(import_scene|wm\.obj_import|wm\.gltf_import|wm\.fbx_import|SUBSURF|BEVEL|bmesh\.ops\.bevel)\b/i.test(content);
  if (primitiveMatches && primitiveMatches.length >= 6 && !hasRealImportOrRefine) {
    findings.push({
      id: "blender_primitive_slop",
      severity: "P1",
      category: "visual",
      file: relFile,
      line: 1,
      snippet: `${primitiveMatches.length} raw primitive_*_add calls without bevel/subsurf or asset import`,
      message: "Blender primitive-soup AI slop detected (many raw primitives stacked without bevels or real mesh imports).",
      fix: "Use `generate_3d` / `search_assets` for complex subjects, or add proper bmesh modeling, bevels, and smooth/weighted normals.",
    });
    penalty += 14;
  }

  // 2. Missing outward normal recalculation when building/modifying meshes or exporting
  const modifiesOrExportsMesh =
    /\b(bmesh\.new|boolean|BOOLEAN|mirror|MIRROR|export_scene|wm\.gltf_export|wm\.fbx_export|primitive_)\b/i.test(content);
  const recalculatesNormals = /\b(recalc_face_normals|normals_make_consistent)\b/.test(content);
  if (modifiesOrExportsMesh && !recalculatesNormals) {
    findings.push({
      id: "blender_unrecalculated_normals",
      severity: "P2",
      category: "code",
      file: relFile,
      line: 1,
      snippet: "Blender mesh build/export without recalc_face_normals or normals_make_consistent",
      message: "Blender script builds or exports geometry without recalculating outward face normals.",
      fix: "Run `bmesh.ops.recalc_face_normals(bm, faces=bm.faces)` or `bpy.ops.mesh.normals_make_consistent(inside=False)` before export.",
    });
    penalty += 10;
  }

  // 3. Flat plastic Principled BSDF (no Roughness/Metallic/Normal/Bump variation)
  if (/Principled\s*BSDF|ShaderNodeBsdfPrincipled/.test(content)) {
    const hasSurfaceDetail = /\b(Roughness|Metallic|ShaderNodeTexNoise|ShaderNodeBump|ShaderNodeNormalMap|ShaderNodeTexImage)\b/.test(
      content
    );
    if (!hasSurfaceDetail) {
      findings.push({
        id: "blender_flat_plastic_material",
        severity: "P2",
        category: "visual",
        file: relFile,
        line: 1,
        snippet: "Principled BSDF created without roughness, metallic, or bump/normal micro-detail",
        message: "Flat default Principled BSDF material detected in Blender script.",
        fix: "Configure Roughness/Metallic values and connect procedural noise/bump or PBR image textures.",
      });
      penalty += 8;
    }
  }

  // 4. Scene prop placement with rotations but zero facing-angle math or bounding-box collision checks
  const placesFurnitureProps =
    /\b(chair|sofa|couch|lounger|dining|kitchen|railing|balustrade|fence|stair)\b/i.test(content) &&
    /\brotation_euler\b/.test(content);
  const hasSpatialVerification = /\b(atan2|bound_box|to_track_quat|check_collision|check_overlap)\b/.test(content);
  if (placesFurnitureProps && !hasSpatialVerification) {
    findings.push({
      id: "blender_unchecked_prop_layout",
      severity: "P2",
      category: "code",
      file: relFile,
      line: 1,
      snippet: "Places furniture/railings with raw rotation_euler without atan2 facing math or bound_box collision checks",
      message: "Blender scene places rotated furniture/railings without facing-direction math or bounding-box collision checks (high risk of backwards chairs and slicing fences).",
      fix: "Compute inward-facing angles via `math.atan2` / `to_track_quat` and run a world-space `bound_box` overlap check across furniture, railings, and pool/wall boundaries.",
    });
    penalty += 10;
  }

  return penalty;
}

function checkWritingAndCodeBloat(
  content: string,
  lines: string[],
  relFile: string,
  ext: string,
  findings: SlopFinding[]
): number {
  let penalty = 0;

  if (COPY_EXTS.has(ext)) {
    const emDashes = content.match(/(—|&mdash;)/g);
    if (emDashes && emDashes.length >= 4) {
      findings.push({
        id: "ai_em_dash_overuse",
        severity: "P2",
        category: "copy",
        file: relFile,
        line: 1,
        snippet: `${emDashes.length} em-dashes (—) found in file`,
        message: "Heavy AI em-dash (`—`) crutch detected in copy/documentation.",
        fix: "Replace em-dashes with periods, commas, or parentheses for natural human pacing.",
      });
      penalty += 10;
    }
  }

  if (CODE_EXTS.has(ext) && lines.length > 900) {
    findings.push({
      id: "code_god_file_bloat",
      severity: "P2",
      category: "code",
      file: relFile,
      line: 1,
      snippet: `${lines.length} lines in a single file`,
      message: "Monolithic god-file bloat (>900 lines) mixes concerns and harms maintainability.",
      fix: "Split UI/routing, business logic, and data access into small, focused modules.",
    });
    penalty += 10;
  }

  return penalty;
}

export function auditWorkspaceSlop(targetPath?: string): SlopAuditReport {
  const start = performance.now();
  const report: SlopAuditReport = {
    scannedFiles: 0,
    slopScore: 0,
    grade: "Clean",
    findings: [],
    durationMs: 0,
    notes: [],
  };

  if (!targetPath || !targetPath.trim() || targetPath.includes("\0")) {
    report.notes.push("No valid workspace or file path provided for slop audit.");
    report.durationMs = Math.round(performance.now() - start);
    return report;
  }

  const candidate = path.resolve(targetPath);
  if (!fs.existsSync(candidate)) {
    report.notes.push("Target path does not exist.");
    report.durationMs = Math.round(performance.now() - start);
    return report;
  }

  let resolved: string;
  try {
    resolved = fs.realpathSync(candidate);
  } catch {
    report.notes.push("Target path could not be accessed.");
    report.durationMs = Math.round(performance.now() - start);
    return report;
  }

  const stat = fs.lstatSync(resolved);
  const checkDir = stat.isDirectory() ? resolved : path.dirname(resolved);
  if (isSensitiveDirectory(checkDir) || !isPathWithinAllowedRoots(checkDir)) {
    report.notes.push("Blocked sensitive or disallowed directory.");
    report.durationMs = Math.round(performance.now() - start);
    return report;
  }

  const filesToScan: Array<{ abs: string; rel: string; ext: string }> = [];

  if (stat.isFile()) {
    const baseName = path.basename(resolved);
    const ext = path.extname(baseName).toLowerCase();
    if (!isSecretFile(baseName) && AUDIT_EXTENSIONS.has(ext) && stat.size <= MAX_FILE_BYTES) {
      filesToScan.push({ abs: resolved, rel: baseName, ext });
    }
  } else if (stat.isDirectory()) {
    const walk = (dir: string, relPrefix: string, depth: number): void => {
      if (depth > 4 || filesToScan.length >= MAX_FILES) return;
      let entries: fs.Dirent[];
      try {
        entries = fs.readdirSync(dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const entry of entries) {
        if (filesToScan.length >= MAX_FILES) break;
        if (entry.isSymbolicLink() || isSecretFile(entry.name)) continue;
        if (entry.isDirectory()) {
          if (IGNORED_DIRS.has(entry.name)) continue;
          const nextRel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
          walk(path.join(dir, entry.name), nextRel, depth + 1);
        } else {
          const ext = path.extname(entry.name).toLowerCase();
          if (!AUDIT_EXTENSIONS.has(ext)) continue;
          const abs = path.join(dir, entry.name);
          try {
            const fstat = fs.lstatSync(abs);
            if (!fstat.isFile() || fstat.size > MAX_FILE_BYTES) continue;
          } catch {
            continue;
          }
          filesToScan.push({
            abs,
            rel: relPrefix ? `${relPrefix}/${entry.name}` : entry.name,
            ext,
          });
        }
      }
    };
    walk(resolved, "", 0);
  }

  let totalPenalty = 0;

  for (const file of filesToScan) {
    if (report.findings.length >= MAX_FINDINGS) break;
    let content: string;
    try {
      content = fs.readFileSync(file.abs, "utf8");
    } catch {
      continue;
    }
    report.scannedFiles++;
    const lines = content.split(/\r?\n/);
    const seenRulesInFile = new Set<string>();

    for (let i = 0; i < lines.length; i++) {
      if (report.findings.length >= MAX_FINDINGS) break;
      const lineText = lines[i];
      for (const rule of SLOP_RULES) {
        if (seenRulesInFile.has(rule.id)) continue;
        if (rule.extensions && !rule.extensions.has(file.ext)) continue;
        if (rule.regex.test(lineText)) {
          seenRulesInFile.add(rule.id);
          report.findings.push({
            id: rule.id,
            severity: rule.severity,
            category: rule.category,
            file: file.rel,
            line: i + 1,
            snippet: lineText.trim().slice(0, 120),
            message: rule.message,
            fix: rule.fix,
          });
          totalPenalty += rule.penalty;
        }
      }
    }

    if (UI_EXTS.has(file.ext) && report.findings.length < MAX_FINDINGS) {
      totalPenalty += checkStructuralHeroSlop(content, file.rel, report.findings);
      totalPenalty += checkSkippedHeadings(content, file.rel, report.findings);
    }

    if (file.ext === ".py" && report.findings.length < MAX_FINDINGS) {
      totalPenalty += checkBlenderPythonSlop(content, file.rel, report.findings);
    }

    if (report.findings.length < MAX_FINDINGS) {
      totalPenalty += checkWritingAndCodeBloat(content, lines, file.rel, file.ext, report.findings);
    }
  }

  report.slopScore = Math.min(100, totalPenalty);
  if (report.slopScore === 0) report.grade = "Clean";
  else if (report.slopScore <= 20) report.grade = "Minor Slop";
  else if (report.slopScore <= 50) report.grade = "Noticeable AI Slop";
  else report.grade = "Peak AI Slop";

  report.durationMs = Math.round(performance.now() - start);
  return report;
}
