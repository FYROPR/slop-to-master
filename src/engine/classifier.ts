import type { Archetype, ClarityBreakdown, PromptDiagnostics, WorkspaceContext } from "../types.js";

const ARCHETYPE_PATTERNS: Array<{ archetype: Archetype; weight: number; regex: RegExp }> = [
  {
    archetype: "video",
    weight: 4.5,
    regex: /\b(remotion|ffmpeg|manim|video\s+gen(eration)?|promo\s+video|motion\s+graphics|youtube\s+short|tiktok\s+video|instagram\s+reel|render\s+a?\s*video|mp4|video\s+with\s+code|animated\s+video)\b/i,
  },
  {
    archetype: "image",
    weight: 4.5,
    regex: /\b(image\s+gen(eration)?|generate\s+images?|og\s+image|thumbnail\s+gen|satori|banner\s+gen|poster\s+gen|svg\s+gen|generative\s+art|shader\s+art|imagen|flux|dall-?e)\b/i,
  },
  {
    archetype: "ai_agent",
    weight: 4.0,
    regex: /\b(ai\s+agent|chatbot|rag\b|mcp\s+server|tool\s+calling|function\s+calling|llm\s+app|gemini\s+api|openai\s+api|claude\s+api|ai\s+workflow|embeddings?|vector\s+db)\b/i,
  },
  {
    archetype: "saas",
    weight: 3.5,
    regex: /\b(saas|stripe|polar\.sh|lemon\s?squeezy|subscription|billing|paywall|checkout|multi[- ]?tenant|rbac|license\s+key)\b/i,
  },
  {
    archetype: "mobile",
    weight: 4.0,
    regex: /\b(react\s+native|expo|flutter|swiftui|ios\s+app|android\s+app|mobile\s+app)\b/i,
  },
  {
    archetype: "security",
    weight: 4.5,
    regex: /\b(security\s+audit|harden|pentest|vulnerability|vulnerabilities|owasp|sqli|xss|csrf|ssrf|idor|rate\s+limit|not\s+secure|get(ting)?\s+hacked|secure\s+(my|the)\s+(backend|api|app|mcp|server))\b/i,
  },
  {
    archetype: "devops",
    weight: 4.0,
    regex: /\b(docker|dockerfile|docker-compose|kubernetes|k8s|ci\/cd|github\s+actions|terraform|deploy(ment)?\s+pipeline|nginx|containerize)\b/i,
  },
  {
    archetype: "database",
    weight: 3.5,
    regex: /\b(database\s+schema|migration|prisma\s+schema|drizzle\s+schema|rls\b|row[- ]level\s+security|sql\s+index|n\+1|query\s+performance|normalize\s+db)\b/i,
  },
  {
    archetype: "automation",
    weight: 4.0,
    regex: /\b(scrape|scraper|scraping|playwright\s+bot|browser\s+automation|etl\b|data\s+pipeline|automate\s+workflow|batch\s+pipeline)\b/i,
  },
  {
    archetype: "chrome_ext",
    weight: 4.5,
    regex: /\b(chrome\s+extension|browser\s+extension|manifest\s*v3|firefox\s+add-?on|content\s+script|extension\s+popup)\b/i,
  },
  {
    archetype: "desktop",
    weight: 4.5,
    regex: /\b(electron\s+app|tauri\s+app|desktop\s+app|menubar\s+app|system\s+tray\s+app)\b/i,
  },
  {
    archetype: "cli_tool",
    weight: 4.0,
    regex: /\b(cli\s+tool|command[- ]?line\s+(tool|app|utility)|terminal\s+tool|npm\s+cli)\b/i,
  },
  {
    archetype: "game",
    weight: 4,
    regex: /\b(game|roblox|roblox studio|unity|godot|unreal|blender|3d\s+models?|hill\s+climb|racing|physics|wheelie|stoppie|biome|terrain|tires?|vfx|particles?|player|npc|enemy|fps|platformer|rpg|shooter)\b/i,
  },
  {
    archetype: "bugfix",
    weight: 3,
    regex: /\b(fix|bug|broken|crash(es|ing)?|error|fail(s|ing|ed)?|doesn'?t work|not working|issue|glitch|freeze|stuck|undefined|null|exception|500|404|overflow)\b/i,
  },
  {
    archetype: "refactor",
    weight: 3,
    regex: /\b(refactor|clean ?up|optimize|speed up|performance|simplify|reorganize|deduplicate|messy|spaghetti|migrate|upgrade)\b/i,
  },
  {
    archetype: "api",
    weight: 2.5,
    regex: /\b(api|endpoint|route|backend|server|database|db|sql|postgres|prisma|drizzle|webhook|rest|graphql|auth(entication)?\s+(api|endpoint|middleware)|crud)\b/i,
  },
  {
    archetype: "ui",
    weight: 2.5,
    regex: /\b(ui|ux|page|component|button|navbar|sidebar|modal|dialog|form|layout|style|styling|css|tailwind|dark mode|theme|responsive|mobile|landing page|dashboard|card|animation|look(s)?\s+(better|good|cool|modern|nice))\b/i,
  },
  {
    archetype: "greenfield",
    weight: 2,
    regex: /\b(build me|create a(n)?|make me|start a(n)?|new app|new project|from scratch|clone of|saas|website|web app|tool that|bot that)\b/i,
  },
  {
    archetype: "feature",
    weight: 1.5,
    regex: /\b(add|implement|integrate|support|enable|allow users? to|feature|export|import|search|filter|sort|notifications?|settings?)\b/i,
  },
];

export function classifyArchetype(
  prompt: string,
  workspace: WorkspaceContext,
  diagnostics?: PromptDiagnostics
): Archetype {
  const scores: Record<Archetype, number> = {
    game: 0,
    video: 0,
    image: 0,
    ai_agent: 0,
    saas: 0,
    mobile: 0,
    security: 0,
    devops: 0,
    database: 0,
    automation: 0,
    chrome_ext: 0,
    desktop: 0,
    cli_tool: 0,
    greenfield: 0,
    feature: 0,
    ui: 0,
    bugfix: 0,
    api: 0,
    refactor: 0,
  };

  for (const rule of ARCHETYPE_PATTERNS) {
    const matches = prompt.match(new RegExp(rule.regex.source, "gi"));
    if (matches) {
      scores[rule.archetype] += rule.weight * Math.min(matches.length, 3);
    }
  }

  // Strong platform signal for specialized Pro domains
  if (diagnostics && scores.bugfix === 0 && scores.refactor === 0) {
    if (["roblox", "roblox_blender", "blender", "unity", "godot", "web_3d"].includes(diagnostics.platform)) {
      scores.game += 6;
    } else if (["remotion", "ffmpeg", "manim"].includes(diagnostics.platform)) {
      scores.video += 6;
    } else if (diagnostics.platform === "image_gen") {
      scores.image += 6;
    } else if (diagnostics.platform === "ai_sdk") {
      scores.ai_agent += 5;
    } else if (diagnostics.platform === "saas_stack") {
      scores.saas += 5;
    } else if (diagnostics.platform === "mobile_app") {
      scores.mobile += 6;
    } else if (diagnostics.platform === "security_hardening") {
      scores.security += 6;
    } else if (diagnostics.platform === "devops_cloud") {
      scores.devops += 6;
    } else if (diagnostics.platform === "database_layer") {
      scores.database += 5;
    } else if (diagnostics.platform === "automation_etl") {
      scores.automation += 5;
    } else if (diagnostics.platform === "chrome_ext") {
      scores.chrome_ext += 6;
    } else if (diagnostics.platform === "desktop_app") {
      scores.desktop += 6;
    } else if (diagnostics.platform === "cli") {
      scores.cli_tool += 5;
    }
  }

  const hasSpecializedScore =
    scores.game > 0 ||
    scores.video > 0 ||
    scores.image > 0 ||
    scores.ai_agent > 0 ||
    scores.saas > 0 ||
    scores.mobile > 0 ||
    scores.security > 0 ||
    scores.devops > 0 ||
    scores.database > 0 ||
    scores.automation > 0 ||
    scores.chrome_ext > 0 ||
    scores.desktop > 0 ||
    scores.cli_tool > 0;

  // Strong workspace-aware bias: an empty folder almost always means greenfield (unless specialized)
  if (workspace.isGreenfield && scores.bugfix === 0 && scores.refactor === 0 && !hasSpecializedScore) {
    scores.greenfield += 4;
  } else if (!workspace.isGreenfield && scores.greenfield > 0 && scores.ui === 0 && scores.api === 0 && !hasSpecializedScore) {
    if (!/\b(new project|from scratch|new app)\b/i.test(prompt)) {
      scores.feature += scores.greenfield + 1;
    }
  }

  let best: Archetype = workspace.isGreenfield ? "greenfield" : "feature";
  let bestScore = -1;
  for (const [arch, score] of Object.entries(scores) as Array<[Archetype, number]>) {
    if (score > bestScore) {
      bestScore = score;
      best = arch;
    }
  }

  return bestScore > 0 ? best : workspace.isGreenfield ? "greenfield" : "feature";
}

export function analyzeClarity(prompt: string, diagnostics?: PromptDiagnostics): ClarityBreakdown {
  const trimmed = prompt.trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;

  // 1. Concrete goal (25 pts)
  const hasConcreteGoal =
    wordCount >= 8 &&
    !/^(fix it|make it better|do it|help|build something|make a cool app)\.?$/i.test(trimmed);

  // 2. Scope or target files (20 pts)
  const hasScopeOrFiles =
    /([a-z0-9_-]+\.(ts|tsx|js|jsx|py|rs|go|css|html|json|md|lua|luau|rbxl|blend)|\/[a-z0-9/_-]+|`[^`]+`|\b(in|under|inside|file|component|route|module|folder|directory|function|class|script)\s+[a-z0-9_./-]+)/i.test(
      trimmed
    );

  // 3. Constraints or edge cases (20 pts)
  const hasConstraintsOrEdgeCases =
    /\b(constraint|must not|don'?t break|without breaking|edge case|error handling|fallback|loading state|empty state|validation|responsive|accessible|a11y|security|rate limit|backward[s]? compatible|fps|polycount|triangle budget|network ownership)\b/i.test(
      trimmed
    );

  // 4. Concrete technical/data/UX details (20 pts) — do NOT auto-pass just because prompt is long!
  const hasUxOrDataDetails =
    /\b(react|next\.?js|vue|svelte|tailwind|typescript|python|fastapi|express|hono|fastify|postgres|sqlite|better-sqlite3|node:sqlite|localstorage|supabase|oauth|jwt|scrypt|zod|json|csv|rest|graphql|manifest\.json|electron|tauri|ffmpeg|remotion|blender|bmesh|schema|fields?:|columns?:|props?:|when clicked|returns?|status \d{3}|surfaceappearance|springconstraint|hingeconstraint|cylindricalconstraint|luau|pbr|fbx|glb)\b/i.test(
      trimmed
    );

  // 5. Verification criteria (15 pts)
  const hasVerificationCriteria =
    /\b(test|vitest|jest|pytest|playwright|verify|verification|done when|acceptance criteria|npm run|build passes|typecheck|lint|playtest)\b/i.test(
      trimmed
    );

  let score = 0;
  if (hasConcreteGoal) score += 25;
  else if (wordCount >= 4) score += 10;

  if (hasScopeOrFiles) score += 20;
  if (hasConstraintsOrEdgeCases) score += 20;
  if (hasUxOrDataDetails) score += 20;
  if (hasVerificationCriteria) score += 15;

  const penalties: string[] = [];
  if (diagnostics) {
    if (diagnostics.contradictions.length > 0) {
      score -= 15 * diagnostics.contradictions.length;
      penalties.push(`-${15 * diagnostics.contradictions.length} pts: ${diagnostics.contradictions.length} contradiction(s) or platform-limit clash(es) detected`);
    }
    if (diagnostics.isScopeOverloaded) {
      score -= 15;
      penalties.push(`-15 pts: Scope overload (${diagnostics.scopeItems.length} major systems requested in one shot without a Phase 1 vertical slice)`);
    }
    if (/\b(and\s+so\s+on|etc\.?|kinda|stuff\s+like\s+that|cool|nice)\b/i.test(trimmed)) {
      score -= 10;
      penalties.push("-10 pts: Vague filler language ('and so on', 'kinda', 'cool') instead of explicit specs");
    }
  }

  const missingSignals: string[] = [];
  if (!hasConcreteGoal) missingSignals.push("Concrete, unambiguous end-state goal");
  if (!hasScopeOrFiles) missingSignals.push("Target files, modules, or explicit project/asset boundaries");
  if (!hasConstraintsOrEdgeCases) missingSignals.push("Technical constraints, budgets, and edge cases");
  if (!hasUxOrDataDetails) missingSignals.push("Concrete technical specs (stack, physics/data model, or asset pipeline)");
  if (!hasVerificationCriteria) missingSignals.push("Objective verification criteria (tests, build, or playtest checks)");

  return {
    score: Math.max(0, Math.min(100, score)),
    hasConcreteGoal,
    hasScopeOrFiles,
    hasConstraintsOrEdgeCases,
    hasUxOrDataDetails,
    hasVerificationCriteria,
    penalties,
    missingSignals,
  };
}
