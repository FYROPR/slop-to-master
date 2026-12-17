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

  it("catches functional AI slop (fake Math.random confirmation IDs and simulated API submissions)", () => {
    const dir = makeTempDir("stm-func-slop-");
    fs.writeFileSync(
      path.join(dir, "app.js"),
      `function submitReservation() {
  const refNumber = String(Math.floor(1000 + Math.random() * 9000));
  // simulate api delay
  setTimeout(() => console.log("Order #" + refNumber), 400);
}`
    );

    const report = auditWorkspaceSlop(dir);
    const ids = report.findings.map((f) => f.id);
    expect(ids).toContain("fake_random_confirmation_id");
    expect(ids).toContain("fake_simulated_submission");
    expect(report.slopScore).toBeGreaterThanOrEqual(24);
  });

  it("catches Blender Python slop (primitive soup, missing normal recalc, flat Principled BSDF)", () => {
    const dir = makeTempDir("stm-blender-slop-");
    fs.writeFileSync(
      path.join(dir, "build_car.py"),
      `import bpy
bpy.ops.mesh.primitive_cube_add()
bpy.ops.mesh.primitive_cube_add()
bpy.ops.mesh.primitive_cylinder_add()
bpy.ops.mesh.primitive_cylinder_add()
bpy.ops.mesh.primitive_uv_sphere_add()
bpy.ops.mesh.primitive_uv_sphere_add()
chair = bpy.context.active_object
chair.rotation_euler = (0, 0, 1.57)
mat = bpy.data.materials.new("Body")
mat.use_nodes = True
bsdf = mat.node_tree.nodes.get("Principled BSDF")
bpy.ops.export_scene.gltf(filepath="car.glb")`
    );

    const report = auditWorkspaceSlop(dir);
    const ids = report.findings.map((f) => f.id);
    expect(ids).toContain("blender_primitive_slop");
    expect(ids).toContain("blender_unrecalculated_normals");
    expect(ids).toContain("blender_flat_plastic_material");
    expect(ids).toContain("blender_unchecked_prop_layout");
    expect(report.slopScore).toBeGreaterThanOrEqual(42);
  });

  it("catches AI writing tells (em-dash crutches, negative parallelism, participle padding, buzzwords)", () => {
    const dir = makeTempDir("stm-writing-slop-");
    fs.writeFileSync(
      path.join(dir, "README.md"),
      `# Studio\n\nIt's not just a tool, it's a revolution — built carefully — with a meticulously crafted workflow — designed for speed — and clarity, showcasing a commitment to quality.`
    );

    const report = auditWorkspaceSlop(dir);
    const ids = report.findings.map((f) => f.id);
    expect(ids).toContain("ai_em_dash_overuse");
    expect(ids).toContain("ai_negative_parallelism");
    expect(ids).toContain("ai_participle_padding");
    expect(ids).toContain("ai_marketing_buzzwords");
  });

  it("catches AI code slop (TODO stubs, narrating comments, redundant boolean returns, god-file bloat)", () => {
    const dir = makeTempDir("stm-code-slop-");
    const fillerLines = Array.from({ length: 905 }, (_, i) => `const item_${i} = ${i};`).join("\n");
    fs.writeFileSync(
      path.join(dir, "service.ts"),
      `export function check(ok: boolean) {
  // increment the counter
  if (ok) { return true; } else { return false; }
}
export function save() {
  throw new Error("Not implemented");
}
${fillerLines}`
    );

    const report = auditWorkspaceSlop(dir);
    const ids = report.findings.map((f) => f.id);
    expect(ids).toContain("code_todo_stub");
    expect(ids).toContain("code_narrating_comment");
    expect(ids).toContain("code_redundant_boolean_return");
    expect(ids).toContain("code_god_file_bloat");
  });

  it("catches security leaks, SQLi, XSS, accessibility gaps, placeholder images, and lint suppressions", () => {
    const dir = makeTempDir("stm-sec-a11y-");
    fs.writeFileSync(
      path.join(dir, "Page.tsx"),
      `// @ts-ignore
export function Page({ id, name }: { id: string; name: string }) {
  const key = "sk_live_TEST_SECRET_TOKEN_123456";
  const q = \`SELECT * FROM users WHERE id = \${id}\`;
  return (
    <div onClick={() => console.log(key, q)}>
      <img src="https://via.placeholder.com/300" />
      <div dangerouslySetInnerHTML={{ __html: name }} />
      <p>In conclusion, this is great.</p>
    </div>
  );
}`
    );

    const report = auditWorkspaceSlop(dir);
    const ids = report.findings.map((f) => f.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        "secret_hardcoded_key",
        "security_sql_interpolation",
        "security_raw_html_xss",
        "a11y_clickable_div_span",
        "a11y_missing_img_alt",
        "visual_placeholder_image_url",
        "code_lint_ts_suppression",
        "copy_ai_opener_filler",
      ])
    );
    expect(report.slopScore).toBeGreaterThanOrEqual(80);
  });
});
