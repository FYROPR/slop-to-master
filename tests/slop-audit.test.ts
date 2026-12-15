import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { auditWorkspaceSlop } from "../src/scanner/slop-audit.js";

const tempDirs: string[] = [];

function makeTempDir(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("deterministic AI-slop auditor", () => {
  it("flags purple neon gradients, AI buzzword copy, fake social proof, skipped headings, and code slop", () => {
    const dir = makeTempDir("stm-slop-");
    fs.writeFileSync(
      path.join(dir, "index.html"),
      `<!DOCTYPE html>
<html><body class="bg-zinc-950 from-indigo-500 via-purple-500 to-cyan-500">
  <h1>Elevate your workflow in today's fast-paced digital landscape</h1>
  <h3>Trusted by AcmeCorp</h3>
</body></html>`
    );
    fs.writeFileSync(
      path.join(dir, "app.ts"),
      `export function run(x: any) {
  console.log("🚀 Server started!");
  try { return x; } catch {}
}`
    );

    const report = auditWorkspaceSlop(dir);
    expect(report.scannedFiles).toBe(2);
    expect(report.slopScore).toBeGreaterThanOrEqual(50);
    expect(report.grade).toBe("Peak AI Slop");
    const ids = report.findings.map((f) => f.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        "purple_neon_gradient",
        "ai_marketing_buzzwords",
        "fake_placeholder_social_proof",
        "skipped_heading_level",
        "emoji_in_code_logs",
        "empty_catch_block",
        "typescript_any_escape",
      ])
    );
  });

  it("scores clean human-crafted files at 0 (Clean)", () => {
    const dir = makeTempDir("stm-clean-");
    fs.writeFileSync(
      path.join(dir, "index.html"),
      `<!DOCTYPE html>
<html><body>
  <h1>Invoice Tracker</h1>
  <h2>Recent Payments</h2>
  <p>Export monthly totals to CSV in one click.</p>
</body></html>`
    );

    const report = auditWorkspaceSlop(dir);
    expect(report.scannedFiles).toBe(1);
    expect(report.slopScore).toBe(0);
    expect(report.grade).toBe("Clean");
    expect(report.findings).toEqual([]);
  });

  it("catches Tier-2 tasteful AI slop (eyebrow kickers and italic-accented h1)", () => {
    const dir = makeTempDir("stm-tier2-");
    fs.writeFileSync(
      path.join(dir, "index.html"),
      `<!DOCTYPE html>
<html><body>
  <p class="hero-kicker">HARVEST RELEASE · WINTER 2026</p>
  <h1>Roasted for <em>clarity</em> and sweetness</h1>
</body></html>`
    );

    const report = auditWorkspaceSlop(dir);
    const ids = report.findings.map((f) => f.id);
    expect(ids).toContain("ai_eyebrow_kicker");
    expect(ids).toContain("italic_accent_headline");
    expect(report.slopScore).toBeGreaterThan(0);
  });
});
