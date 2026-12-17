import { getLicenseStatus } from "../license/manager.js";
import { scanWorkspace } from "../scanner/workspace.js";
import type {
  Archetype,
  ClarifyingQuestion,
  Playbook,
  PromptDiagnostics,
  TranslateOptions,
  TranslationResult,
  WorkspaceContext,
} from "../types.js";
import { getAntiSlopChecklist } from "./antislop.js";
import { analyzeClarity, classifyArchetype } from "./classifier.js";
import { diagnosePrompt } from "./diagnostics.js";
import { getPlatformArchitectureSpecs, getSelfAuditRubric, isProArchetype, PLAYBOOKS } from "./playbooks.js";
import { detectClarifyingQuestions } from "./questions.js";

const ALREADY_CLEAR_THRESHOLD = 80;

function formatVerifyCommands(
  workspace: WorkspaceContext,
  archetype: Archetype,
  diagnostics: PromptDiagnostics,
  enforceFunctionalBackend: boolean
): string[] {
  if (archetype === "game" && (diagnostics.platform === "roblox" || diagnostics.platform === "roblox_blender")) {
    return [
      "Run Roblox Studio Playtest (`start_stop_play`) AND actively test every control axis (`W`=forward/wheelie, `S`=reverse/stoppie, `A`=turn LEFT, `D`=turn RIGHT) — '0 console errors' alone does NOT pass!",
      "Capture BOTH a close-up vehicle/sign screenshot and a wide landscape screenshot (`screen_capture`), and inspect them critically for clipped text, primitive shapes, floating void edges, or debug lines.",
      "Verify hero vehicle and environment assets are real imported/generated 3D meshes with PBR `SurfaceAppearance` (<=15k tris/MeshPart) and smooth 60 FPS performance.",
      "Verify wheel-contact dirt `ParticleEmitter`s and verified Creator Store `AudioPlayer` loops react dynamically to throttle and terrain with zero console errors.",
    ];
  }

  if (diagnostics.platform === "blender") {
    return [
      "Check `get_addon_status` (or note if disabled/timed out) and enforce the Honesty Gate before hand-coding complex photorealistic geometry.",
      "Run a Python world-space `bound_box` + `recalc_face_normals` audit across all objects (zero interpenetration, zero backwards chairs, zero floating parts, zero inside-out faces).",
      "Render and visually inspect denoised multi-angle (`front`, `side`, `top`, `3/4`) AND close-up zone camera renders (checking for wavy Subsurf reflections, speckled glass, or clipped wheel arches).",
    ];
  }

  if (archetype === "video") {
    return [
      "Render the actual `.mp4` output (H.264 `yuv420p`) and verify zero build, runtime, or FFmpeg errors.",
      "Extract 3–4 keyframe stills (start, middle, climax, end) and visually inspect for crisp typography, safe margins, and zero blank/clipped frames.",
    ];
  }

  if (archetype === "image") {
    return [
      "Run the image generation/render script and verify output file(s) exist at the exact requested dimensions and format.",
      "Visually inspect the generated image(s) to confirm sharp fonts, zero text overflow, and balanced contrast.",
    ];
  }

  const cmds: string[] = [];
  const pm = workspace.packageManager;
  const runPrefix = pm === "pnpm" ? "pnpm" : pm === "yarn" ? "yarn" : pm === "bun" ? "bun run" : "npm run";

  if (workspace.scripts.typecheck) cmds.push(`${runPrefix} typecheck`);
  if (workspace.scripts.lint) cmds.push(`${runPrefix} lint`);
  if (workspace.scripts.test) {
    if (pm === "npm" || pm === "pnpm" || pm === "yarn" || pm === "bun") {
      cmds.push(`${pm} test`);
    } else {
      cmds.push(workspace.scripts.test);
    }
  }
  if (workspace.scripts.build) {
    if (pm === "npm" || pm === "pnpm" || pm === "yarn" || pm === "bun") {
      cmds.push(`${runPrefix} build`);
    } else {
      cmds.push(workspace.scripts.build);
    }
  }

  if (cmds.length === 0) {
    if (workspace.isGreenfield) {
      cmds.push("Run the project's build/typecheck and automated tests (or start the app and verify the main flow end-to-end).");
    } else {
      cmds.push("Run the repository's build, lint, and test commands (or verify runtime behavior directly) and report exact output.");
    }
  }

  if (enforceFunctionalBackend) {
    cmds.push(
      "Start the backend server and verify a real end-to-end write → read round-trip (submit a form/order/booking via the UI or HTTP API, confirm HTTP 200/201, and verify the saved record persists across a reload)."
    );
  }
  return cmds;
}

function buildContextSection(workspace: WorkspaceContext, diagnostics: PromptDiagnostics): string {
  const lines: string[] = [`- Detected Platform / Domain: \`${diagnostics.platform}\``];

  if (!workspace.exists) {
    lines.push(`- Workspace: Prompt-only / greenfield mode (${workspace.notes[0] ?? "no local workspace attached"})`);
    return lines.join("\n");
  }

  lines.push(
    `- Project: \`${workspace.projectName}\` (${workspace.isGreenfield ? "Greenfield / empty workspace" : "Existing repository"})`,
    `- Languages: ${workspace.languages.length > 0 ? workspace.languages.join(", ") : "Not detected yet"}`,
    `- Frameworks / Tools: ${workspace.frameworks.length > 0 ? workspace.frameworks.join(", ") : "None detected"}`,
    `- Package Manager: ${workspace.packageManager}`
  );

  const scriptNames = Object.keys(workspace.scripts);
  if (scriptNames.length > 0) {
    lines.push(`- Available Scripts: ${scriptNames.map((s) => `\`${s}\``).join(", ")}`);
  }
  if (workspace.topLevelEntries.length > 0) {
    const preview = workspace.topLevelEntries.slice(0, 15).join(", ");
    const extra = workspace.topLevelEntries.length > 15 ? ` (+${workspace.topLevelEntries.length - 15} more)` : "";
    lines.push(`- Top-Level Structure: ${preview}${extra}`);
  }

  return lines.join("\n");
}

function buildMasterPromptContract(
  playbook: Playbook,
  workspace: WorkspaceContext,
  diagnostics: PromptDiagnostics,
  answers?: Record<string, string>
): string {
  const userChoseStatic = Boolean(
    answers?.site_functionality && /static\s+frontend\s+mockup/i.test(answers.site_functionality)
  );
  const enforceFunctionalBackend = diagnostics.needsFunctionalBackend && !userChoseStatic;
  const verifyCommands = formatVerifyCommands(workspace, playbook.id, diagnostics, enforceFunctionalBackend);
  const rawPlatformSpecs = getPlatformArchitectureSpecs(
    diagnostics.platform === "general" && enforceFunctionalBackend ? "web" : diagnostics.platform
  );
  const platformSpecs = userChoseStatic && diagnostics.platform === "web" ? [] : rawPlatformSpecs;
  const selfAudit = getSelfAuditRubric(playbook.id, diagnostics.platform);
  const antiSlopRules = getAntiSlopChecklist(playbook.id, diagnostics.explicitAntiSlop, diagnostics.platform);

  const sections: string[] = [
    `# MASTER PROMPT CONTRACT`,
    ``,
    `## ROLE & MISSION`,
    `Act as a **${playbook.role}** executing a **${playbook.title}** (\`platform: ${diagnostics.platform}\`).`,
  ];

  if (answers && Object.keys(answers).length > 0) {
    sections.push(
      ``,
      `## LOCKED USER DECISIONS`,
      ...Object.entries(answers).map(([key, val]) => `- **${key}:** ${val}`)
    );
  }

  // Decomposed requirements (clean structured breakdown instead of dumping raw slop)
  const systemEntries = Object.entries(diagnostics.extractedSystems);
  if (systemEntries.length > 0) {
    sections.push(``, `## DECOMPOSED FEATURE REQUIREMENTS`);
    for (const [bucket, items] of systemEntries) {
      sections.push(`### ${bucket}`);
      for (const item of items) {
        sections.push(`- ${item}`);
      }
    }
  }

  // Concrete engineering translation of casual buzzwords
  if (diagnostics.buzzwordTranslations.length > 0) {
    sections.push(
      ``,
      `## CASUAL-TO-ENGINEERING TRANSLATION (CONCRETE SPECS)`,
      ...diagnostics.buzzwordTranslations.map(
        (b) => `- **"${b.phrase}"** → ${b.engineeringMeaning}`
      )
    );
  }

  // Contradictions / engine realities resolved
  if (diagnostics.contradictions.length > 0) {
    sections.push(
      ``,
      `## CONTRADICTIONS & ENGINE REALITIES TO RESPECT`,
      ...diagnostics.contradictions.map(
        (c) => `- **${c.summary}:** ${c.suggestedResolution}`
      )
    );
  }

  // Phased delivery plan when scope is overloaded
  if (diagnostics.isScopeOverloaded) {
    sections.push(
      ``,
      `## PHASED DELIVERY PLAN (ANTI-SCOPE-CREEP)`,
      `Detected **${diagnostics.scopeItems.length} major subsystems**: ${diagnostics.scopeItems.join("; ")}.`,
      `- **Phase 1 (Vertical Slice — Build & Verify First):** Deliver 1 complete end-to-end playable/working slice (core loop + primary asset/feature + physics/VFX/audio or core data flow) and verify it works cleanly.`,
      `- **Phase 2 (Content Expansion):** Only after Phase 1 passes verification, expand to the remaining maps/biomes, extra models, and secondary polish.`
    );
  }

  // Platform-specific architecture specs
  if (platformSpecs.length > 0) {
    sections.push(
      ``,
      `## PLATFORM ARCHITECTURE & PIPELINE (${diagnostics.platform.toUpperCase()})`,
      ...platformSpecs.map((spec) => `- ${spec}`)
    );
  }

  // Automatic security guardrails whenever prompt touches auth, payments, SQL, uploads, or admin routes
  if (diagnostics.isSecurityCritical) {
    sections.push(
      ``,
      `## SECURITY & TRUST BOUNDARY GUARDRAILS`,
      `- Enforce server-side authentication and object-ownership checks on every protected route/mutation (never trust client-sent user IDs, roles, or prices).`,
      `- Use parameterized queries / typed ORM builders only (zero string-interpolated SQL) and validate/sanitize all request inputs and file paths.`,
      `- Store secrets exclusively in environment variables (never hardcoded or exposed in client bundles) and hash passwords with \`scrypt\` / \`argon2\` / \`bcrypt\`.`
    );
  }

  sections.push(
    ``,
    `## DETECTED WORKSPACE CONTEXT`,
    buildContextSection(workspace, diagnostics),
    ``,
    `## SENIOR-DEV ENGINEERING CHECKLIST`,
    ...playbook.seniorChecklist.map((item) => `- ${item}`),
    ``,
    `## ANTI-AI-SLOP GUARDRAILS (NO GENERIC AI OUTPUT)`,
    ...antiSlopRules.map((item) => `- ${item}`),
    ``,
    `## CONSTRAINTS`,
    ...playbook.defaultConstraints.map((item) => `- ${item}`),
    ``,
    `## DONE WHEN (ACCEPTANCE CRITERIA)`,
    ...playbook.defaultDoneWhen.map((item) => `- ${item}`),
    ``,
    `## VERIFY`,
    ...verifyCommands.map((cmd) => `- ${cmd}`),
    ``,
    `## FINAL SELF-AUDIT (MUST HONESTLY PASS BEFORE REPORTING DONE)`,
    ...selfAudit.map((item) => `- [ ] ${item}`),
    ``,
    `## STOP RULES`,
    ...playbook.stopRules.map((item) => `- ${item}`)
  );

  return sections.join("\n");
}

function buildAiDirective(
  status: TranslationResult["status"],
  questions: ClarifyingQuestion[],
  clarityScore: number,
  diagnostics: PromptDiagnostics
): string {
  if (status === "needs_clarification") {
    const conflictNote =
      diagnostics.contradictions.length > 0
        ? ` Caught ${diagnostics.contradictions.length} contradiction/platform-limit issue(s).`
        : "";
    const scopeNote = diagnostics.isScopeOverloaded
      ? ` Scope overload detected (${diagnostics.scopeItems.length} major systems).`
      : "";
    return [
      `Prompt clarity scored ${clarityScore}/100.${conflictNote}${scopeNote}`,
      `DO NOT start building yet. Present the ${questions.length} concise multiple-choice question(s) to the user first, then call \`refine_with_answers\` to lock the final Master Prompt Contract.`,
    ].join(" ");
  }

  if (status === "already_clear") {
    return [
      `Prompt is already clear (${clarityScore}/100).`,
      `Proceed directly to implementation using the Master Prompt Contract's architecture specs and VERIFY checks.`,
    ].join(" ");
  }

  return [
    `Master Prompt Contract is locked and ready (clarity ${clarityScore}/100, platform: ${diagnostics.platform}).`,
    `Execute it cleanly end-to-end following the Phased Delivery Plan (if present), concrete engineering specs, and VERIFY checks.`,
  ].join(" ");
}

export function translatePrompt(options: TranslateOptions): TranslationResult {
  const rawPrompt = options.prompt.trim();
  const workspace = scanWorkspace(options.workspacePath);
  const diagnostics = diagnosePrompt(rawPrompt, workspace);
  const detectedArchetype = classifyArchetype(rawPrompt, workspace, diagnostics);
  const isPro = getLicenseStatus().isPro;
  const gatedProPack = isProArchetype(detectedArchetype) && !isPro;
  const archetype: Archetype = gatedProPack ? (workspace.isGreenfield ? "greenfield" : "feature") : detectedArchetype;
  const playbook = PLAYBOOKS[archetype];
  const clarity = analyzeClarity(rawPrompt, diagnostics);

  const hasAnswers = Boolean(options.answers && Object.keys(options.answers).length > 0);
  const questions =
    options.skipQuestions || hasAnswers || (clarity.score >= ALREADY_CLEAR_THRESHOLD && diagnostics.contradictions.length === 0)
      ? []
      : detectClarifyingQuestions(rawPrompt, archetype, workspace, diagnostics, options.answers);

  let status: TranslationResult["status"];
  if (questions.length > 0) {
    status = "needs_clarification";
  } else if (!hasAnswers && clarity.score >= ALREADY_CLEAR_THRESHOLD) {
    status = "already_clear";
  } else {
    status = "ready";
  }

  let masterPrompt = buildMasterPromptContract(playbook, workspace, diagnostics, options.answers);
  if (gatedProPack) {
    const proTitle = PLAYBOOKS[detectedArchetype].title;
    masterPrompt += `\n\n> **Slop-to-Master Pro (${proTitle}):** Unlock all 10 Pro Playbook Packs — **Video Gen**, **Image Gen**, **Game Dev & 3D**, **AI Agents & RAG**, **SaaS & Payments**, **Mobile Apps**, **Security Hardening**, **DevOps & Docker**, **Database & RLS**, and **Data/Browser Automation** ($3/mo: https://buy.polar.sh/polar_cl_SlZ0VXDWrCiQYiFzhPKFHZTQioOTTJxYJnj632I0pH4 | $19 Lifetime: https://buy.polar.sh/polar_cl_qTX0XJ9wzTe9KcWl1R1IsiBIiz92wVjPdbHCl2KzsrE). Run \`slop-to-master activate <key>\` to unlock.`;
  }
  const aiDirective = buildAiDirective(status, questions, clarity.score, diagnostics);

  return {
    status,
    archetype,
    platform: diagnostics.platform,
    clarity,
    diagnostics,
    workspace,
    questions,
    masterPrompt,
    aiDirective,
  };
}
