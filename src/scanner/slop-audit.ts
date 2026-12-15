import fs from "node:fs";
import path from "node:path";
import { isPathWithinAllowedRoots, isSecretFile, isSensitiveDirectory } from "./workspace.js";

export type SlopSeverity = "P1" | "P2" | "P3";
export type SlopCategory = "visual" | "copy" | "code" | "accessibility";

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
    regex: /\b(delve\s+into|elevate\s+your|unlock\s+your\s+(true\s+)?potential|empower\s+your\s+workflow|in\s+today'?s\s+fast[- ]paced|digital\s+landscape|rich\s+tapestry|true\s+testament\s+to|next[- ]generation\s+synergy|game[- ]changer)\b/i,
    message: "Telltale AI marketing buzzword / cliché copy detected.",
    fix: "Rewrite in plain, concrete human language describing what the product actually does.",
    penalty: 10,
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
  }

  report.slopScore = Math.min(100, totalPenalty);
  if (report.slopScore === 0) report.grade = "Clean";
  else if (report.slopScore <= 20) report.grade = "Minor Slop";
  else if (report.slopScore <= 50) report.grade = "Noticeable AI Slop";
  else report.grade = "Peak AI Slop";

  report.durationMs = Math.round(performance.now() - start);
  return report;
}
