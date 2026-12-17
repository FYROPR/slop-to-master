import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { analyzeClarity, classifyArchetype } from "../src/engine/classifier.js";
import { translatePrompt } from "../src/engine/translator.js";
import { scanWorkspace } from "../src/scanner/workspace.js";

const tempDirs: string[] = [];

function makeTempDir(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe("translation engine", () => {
  it("scores sloppy prompts low and detailed senior prompts high", () => {
    const sloppy = analyzeClarity("make a cool login page");
    const detailed = analyzeClarity(
      "In src/pages/LoginPage.tsx, implement an email/password login form using React and Tailwind CSS with inline validation, loading state, and error handling without breaking existing auth routes. Done when npm run build and vitest tests pass."
    );

    expect(sloppy.score).toBeLessThan(40);
    expect(sloppy.missingSignals.length).toBeGreaterThanOrEqual(3);
    expect(detailed.score).toBeGreaterThanOrEqual(80);
  });

  it("classifies archetypes accurately with workspace context", () => {
    const emptyDir = makeTempDir("stm-arch-empty-");
    const emptyCtx = scanWorkspace(emptyDir);
    expect(classifyArchetype("build me a habit tracker app", emptyCtx)).toBe("greenfield");

    const repoDir = makeTempDir("stm-arch-repo-");
    fs.writeFileSync(path.join(repoDir, "package.json"), JSON.stringify({ name: "app", dependencies: { react: "^19" } }));
    const repoCtx = scanWorkspace(repoDir);

    expect(classifyArchetype("the navbar is broken and crashes on mobile", repoCtx)).toBe("bugfix");
    expect(classifyArchetype("refactor the auth module to clean up spaghetti code", repoCtx)).toBe("refactor");
    expect(classifyArchetype("create a REST API endpoint for user invoices", repoCtx)).toBe("api");
    expect(classifyArchetype("redesign the pricing card UI to look modern", repoCtx)).toBe("ui");
    expect(classifyArchetype("add CSV export feature to the reports table", repoCtx)).toBe("feature");
  });

  it("asks concise clarifying questions for ambiguous sloppy prompts, then locks in after answers", () => {
    const emptyDir = makeTempDir("stm-flow-");
    const first = translatePrompt({
      prompt: "make me a cool login page and dashboard to save tasks",
      workspacePath: emptyDir,
    });

    expect(first.status).toBe("needs_clarification");
    expect(first.questions.length).toBeGreaterThan(0);
    expect(first.questions.length).toBeLessThanOrEqual(3);

    const refined = translatePrompt({
      prompt: "make me a cool login page and dashboard to save tasks",
      workspacePath: emptyDir,
      answers: {
        platform_stack: "React + TypeScript + Vite + Tailwind",
        auth_scope: "Frontend UI + mock/local state first",
        data_storage: "Browser localStorage",
      },
    });

    expect(refined.status).toBe("ready");
    expect(refined.questions).toEqual([]);
    expect(refined.masterPrompt).toContain("# MASTER PROMPT CONTRACT");
    expect(refined.masterPrompt).toContain("LOCKED USER DECISIONS");
    expect(refined.masterPrompt).toContain("React + TypeScript + Vite + Tailwind");
    expect(refined.masterPrompt).toContain("## VERIFY");
  });

  it("catches contradictions, scope overload, and Roblox+Blender specs on a 3D Hill Climb prompt (Pro tier)", () => {
    const prevKey = process.env.SLOP_TO_MASTER_LICENSE_KEY;
    process.env.SLOP_TO_MASTER_LICENSE_KEY = "STM-PRO-TEST-KEY-999";
    try {
      const robloxPrompt =
        "I want to make a game in roblox studio. Its basically hill climb racing but in 3d. I want the quality to be photorealistic and looking real. All the models shoul be made with blender and be high quality and extremely realistic. Like i dont want some low polly game. Basically how the game works is you can only go forwards and backwards. If you go forwards you car kinda does a wheelie and if you go backwards your car does a stoppie. Since you do it 3d i want that youre also able to go left and right. There should be realistic car sounds and so on. I want you to make 3 different maps all in a different biome. Add different car models and look that everything behaves like real life and the physics work";

      const res = translatePrompt({ prompt: robloxPrompt });

      expect(res.archetype).toBe("game");
      expect(res.platform).toBe("roblox_blender");
      expect(res.status).toBe("needs_clarification");
      expect(res.clarity.score).toBeLessThan(40);
      expect(res.diagnostics.contradictions.some((c) => c.id === "movement_axis_conflict")).toBe(true);
      expect(res.diagnostics.contradictions.some((c) => c.id === "roblox_realism_budget")).toBe(true);
      expect(res.diagnostics.isScopeOverloaded).toBe(true);
      expect(res.questions.length).toBe(3);
      expect(res.masterPrompt).toContain("SurfaceAppearance");
      expect(res.masterPrompt).toContain("CylindricalConstraint");
      expect(res.masterPrompt).toContain("PHASED DELIVERY PLAN");
      expect(res.masterPrompt).toContain("HARD ANTI-PRIMITIVE & ANTI-BLOB-PYTHON RULE");
      expect(res.masterPrompt).toContain("GROUND-CONTACT & SLOPE-SINK RULE");
      expect(res.masterPrompt).toContain("recalc_face_normals");
      expect(res.masterPrompt).toContain("FINAL SELF-AUDIT");
      expect(res.masterPrompt).toContain("`A` turns LEFT");
      expect(res.masterPrompt).toContain("UIPadding");
    } finally {
      if (prevKey === undefined) delete process.env.SLOP_TO_MASTER_LICENSE_KEY;
      else process.env.SLOP_TO_MASTER_LICENSE_KEY = prevKey;
    }
  });

  it("gates the Pro game playbook gracefully on Free tier with an upgrade note", () => {
    const prevKey = process.env.SLOP_TO_MASTER_LICENSE_KEY;
    const prevFile = process.env.SLOP_TO_MASTER_LICENSE_FILE;
    delete process.env.SLOP_TO_MASTER_LICENSE_KEY;
    process.env.SLOP_TO_MASTER_LICENSE_FILE = path.join(os.tmpdir(), `nonexistent-${Date.now()}.json`);
    try {
      const res = translatePrompt({ prompt: "make me a 3d racing game in roblox studio" });
      expect(res.archetype).toBe("greenfield");
      expect(res.masterPrompt).toContain("Slop-to-Master Pro");
      expect(res.masterPrompt).toContain("slop-to-master activate");
    } finally {
      if (prevKey === undefined) delete process.env.SLOP_TO_MASTER_LICENSE_KEY;
      else process.env.SLOP_TO_MASTER_LICENSE_KEY = prevKey;
      if (prevFile === undefined) delete process.env.SLOP_TO_MASTER_LICENSE_FILE;
      else process.env.SLOP_TO_MASTER_LICENSE_FILE = prevFile;
    }
  });

  it("supports all 5 new Pro packs (video, image, ai_agent, saas, mobile) when Pro is unlocked", () => {
    const prevKey = process.env.SLOP_TO_MASTER_LICENSE_KEY;
    process.env.SLOP_TO_MASTER_LICENSE_KEY = "STM-PRO-TEST-KEY-999";
    try {
      const videoRes = translatePrompt({ prompt: "make me a cinematic promo video with code for my app" });
      expect(videoRes.archetype).toBe("video");
      expect(videoRes.status).toBe("needs_clarification");
      expect(videoRes.questions.some((q) => q.id === "video_format")).toBe(true);
      expect(videoRes.masterPrompt).toContain("yuv420p");

      const imageRes = translatePrompt({ prompt: "build an OG image generator in code for blog thumbnails" });
      expect(imageRes.archetype).toBe("image");
      expect(imageRes.questions.some((q) => q.id === "image_engine")).toBe(true);
      expect(imageRes.masterPrompt).toContain("2x");

      const agentRes = translatePrompt({ prompt: "build me an AI agent with tool calling and RAG" });
      expect(agentRes.archetype).toBe("ai_agent");
      expect(agentRes.masterPrompt).toContain("maxSteps");

      const saasRes = translatePrompt({ prompt: "add Stripe subscriptions, billing paywall, and webhooks to my SaaS" });
      expect(saasRes.archetype).toBe("saas");
      expect(saasRes.masterPrompt).toContain("idempotent");

      const mobileRes = translatePrompt({ prompt: "build me an Expo React Native mobile app for habit tracking" });
      expect(mobileRes.archetype).toBe("mobile");
      expect(mobileRes.masterPrompt).toContain("KeyboardAvoidingView");

      const secRes = translatePrompt({ prompt: "run a security audit and harden my backend API against SQLi and IDOR" });
      expect(secRes.archetype).toBe("security");
      expect(secRes.masterPrompt).toContain("IDOR");

      const devopsRes = translatePrompt({ prompt: "write a Dockerfile and GitHub Actions CI/CD deployment pipeline" });
      expect(devopsRes.archetype).toBe("devops");
      expect(devopsRes.masterPrompt).toContain("non-root");

      const dbRes = translatePrompt({ prompt: "design a Postgres database schema with migrations and RLS" });
      expect(dbRes.archetype).toBe("database");
      expect(dbRes.masterPrompt).toContain("N+1");

      const autoRes = translatePrompt({ prompt: "build a Playwright browser automation ETL data pipeline" });
      expect(autoRes.archetype).toBe("automation");
      expect(autoRes.masterPrompt).toContain("idempotent");
    } finally {
      if (prevKey === undefined) delete process.env.SLOP_TO_MASTER_LICENSE_KEY;
      else process.env.SLOP_TO_MASTER_LICENSE_KEY = prevKey;
    }
  });

  it("translates placebo phrases ('make no mistakes', 'make it 100x better', 'no AI slop') and asks improvement triage", () => {
    const res = translatePrompt({
      prompt: "make this landing page 100x better, make no mistakes, make it pop and don't make it AI slop",
    });

    expect(res.status).toBe("needs_clarification");
    expect(res.questions.some((q) => q.id === "improvement_focus")).toBe(true);
    expect(res.diagnostics.explicitAntiSlop).toBe(true);
    expect(res.diagnostics.needsImprovementTriage).toBe(true);
    expect(res.masterPrompt).toContain("## ANTI-AI-SLOP GUARDRAILS");
    expect(res.masterPrompt).toContain("THE LOGO SWAP TEST");
    expect(res.masterPrompt).toContain("NO TUTORIAL COMMENTS OR LOG EMOJIS");
    expect(res.masterPrompt).toContain("NO AI MARKETING BUZZWORDS");
    expect(res.masterPrompt).toContain("make no mistakes / zero bugs (placebo phrase)");
  });

  it("uses domain-specific Game Anti-Slop rules (NOT website CSS rules) when 'no AI slop' is used on a 3D game", () => {
    const prevKey = process.env.SLOP_TO_MASTER_LICENSE_KEY;
    process.env.SLOP_TO_MASTER_LICENSE_KEY = "STM-PRO-TEST-KEY-999";
    try {
      const res = translatePrompt({
        prompt: "build me a realistic 3d tank battle game in roblox studio, no AI slop",
      });
      expect(res.archetype).toBe("game");
      expect(res.masterPrompt).toContain("NO ASSET SOUP OR PRIMITIVE/BLOB SLOP");
      expect(res.masterPrompt).toContain("NO DEFAULT BLOOM/GLOW");
      expect(res.masterPrompt).not.toContain("THE LOGO SWAP TEST");
    } finally {
      if (prevKey === undefined) delete process.env.SLOP_TO_MASTER_LICENSE_KEY;
      else process.env.SLOP_TO_MASTER_LICENSE_KEY = prevKey;
    }
  });

  it("marks already-clear prompts as already_clear without blocking", () => {
    const repoDir = makeTempDir("stm-clear-");
    fs.writeFileSync(
      path.join(repoDir, "package.json"),
      JSON.stringify({ name: "demo", scripts: { test: "vitest run", build: "tsc" } })
    );

    const res = translatePrompt({
      prompt:
        "In src/utils/price.ts, fix the tax calculation edge case when discount equals 100% so it returns 0 instead of negative numbers, without breaking existing currency formatting. Add a vitest regression test and verify npm test and npm run build pass.",
      workspacePath: repoDir,
    });

    expect(res.status).toBe("already_clear");
    expect(res.questions).toEqual([]);
    expect(res.masterPrompt).toContain("npm test");
    expect(res.masterPrompt).toContain("npm run build");
  });

  it("detects interactive websites needing a real backend and asks full-stack vs static mockup", () => {
    const emptyDir = makeTempDir("stm-bakery-");
    const res = translatePrompt({
      prompt: "make me a sourdough bakery website where customers can browse loaves and reserve for pickup",
      workspacePath: emptyDir,
    });

    expect(res.status).toBe("needs_clarification");
    expect(res.diagnostics.needsFunctionalBackend).toBe(true);
    expect(res.questions.some((q) => q.id === "site_functionality")).toBe(true);
    expect(res.masterPrompt).toContain("Real Backend + Persistent Database");
    expect(res.masterPrompt).toContain("NO FAKE FRONTEND-ONLY 'DEMO' LOGIC");
    expect(res.masterPrompt).toContain("write → read round-trip");

    // When user explicitly picks static mockup, backend specs/verify are not forced
    const staticRes = translatePrompt({
      prompt: "make me a sourdough bakery website where customers can browse loaves and reserve for pickup",
      workspacePath: emptyDir,
      answers: {
        site_functionality: "Static frontend mockup only — hardcoded demo data & simulated UI states (no real backend)",
      },
    });
    expect(staticRes.status).toBe("ready");
    expect(staticRes.masterPrompt).not.toContain("Start the backend server and verify");
    expect(staticRes.masterPrompt).not.toContain("Real Backend + Persistent Database");

    // When prompt explicitly says static HTML mockup, needsFunctionalBackend is false
    const explicitStatic = translatePrompt({
      prompt: "make me a static HTML mockup only for a bakery website, no backend",
      workspacePath: emptyDir,
    });
    expect(explicitStatic.diagnostics.needsFunctionalBackend).toBe(false);
    expect(explicitStatic.questions.some((q) => q.id === "site_functionality")).toBe(false);
  });

  it("uses dedicated Blender Anti-Slop rules (without Roblox/HUD game rules) for pure Blender 3D prompts", () => {
    const prevKey = process.env.SLOP_TO_MASTER_LICENSE_KEY;
    process.env.SLOP_TO_MASTER_LICENSE_KEY = "STM-PRO-TEST-KEY-999";
    try {
      const res = translatePrompt({
        prompt: "make a realistic vintage camera 3d model in blender",
      });
      expect(res.archetype).toBe("game");
      expect(res.platform).toBe("blender");
      expect(res.status).toBe("needs_clarification");
      expect(res.questions.some((q) => q.id === "blender_workflow")).toBe(true);
      expect(res.masterPrompt).toContain("NO MELTED PRIMITIVE / BMESH BLOB SLOP");
      expect(res.masterPrompt).toContain("EXPLICIT FACING-DIRECTION MATH");
      expect(res.masterPrompt).toContain("ZERO INTERPENETRATION, SLICING RAILINGS, OR DETACHED PARTS");
      expect(res.masterPrompt).toContain("1-TO-1 REFERENCE FIDELITY");
      expect(res.masterPrompt).toContain("MANDATORY MULTI-ANGLE + CLOSE-UP ZONE VISUAL QA");
      expect(res.masterPrompt).not.toContain("NO AI GAME-UI CLICHÉS");
    } finally {
      if (prevKey === undefined) delete process.env.SLOP_TO_MASTER_LICENSE_KEY;
      else process.env.SLOP_TO_MASTER_LICENSE_KEY = prevKey;
    }
  });

  it("injects human writing, anti-cookie-cutter layout, and anti-bloat code rules for websites", () => {
    const emptyDir = makeTempDir("stm-human-web-");
    const res = translatePrompt({
      prompt: "build a landing page for my local ceramics studio",
      workspacePath: emptyDir,
    });

    expect(res.masterPrompt).toContain("KILL THE COOKIE-CUTTER 3-CARD GRID");
    expect(res.masterPrompt).toContain("WRITE LIKE A REAL HUMAN");
    expect(res.masterPrompt).toContain("NO FORMULAIC AI SENTENCE STRUCTURES");
    expect(res.masterPrompt).toContain("NO COPY-PASTE BLOAT OR DUPLICATED UTILITIES");
  });

  it("supports chrome_ext, desktop, cli_tool, free-vs-paid contradiction, and security guardrails", () => {
    const prevKey = process.env.SLOP_TO_MASTER_LICENSE_KEY;
    process.env.SLOP_TO_MASTER_LICENSE_KEY = "STM-PRO-TEST-KEY-999";
    try {
      const extRes = translatePrompt({ prompt: "build a chrome extension with manifest v3 popup" });
      expect(extRes.archetype).toBe("chrome_ext");
      expect(extRes.masterPrompt).toContain("Manifest V3");

      const deskRes = translatePrompt({ prompt: "build an electron desktop app with local notes" });
      expect(deskRes.archetype).toBe("desktop");
      expect(deskRes.masterPrompt).toContain("contextIsolation: true");

      const cliRes = translatePrompt({ prompt: "build a cli tool to format json files" });
      expect(cliRes.archetype).toBe("cli_tool");
      expect(cliRes.masterPrompt).toContain("--json");

      const clashRes = translatePrompt({
        prompt: "make it 100% free with no API key using ElevenLabs and OpenAI",
      });
      expect(clashRes.diagnostics.contradictions.some((c) => c.id === "free_vs_paid_api")).toBe(true);

      const secRes = translatePrompt({
        prompt: "add user login, password reset, and SQL checkout orders, make it responsive",
        skipQuestions: true,
      });
      expect(secRes.diagnostics.isSecurityCritical).toBe(true);
      expect(secRes.masterPrompt).toContain("SECURITY & TRUST BOUNDARY GUARDRAILS");
      expect(secRes.masterPrompt).toContain("375px mobile");
    } finally {
      if (prevKey === undefined) delete process.env.SLOP_TO_MASTER_LICENSE_KEY;
      else process.env.SLOP_TO_MASTER_LICENSE_KEY = prevKey;
    }
  });
});
