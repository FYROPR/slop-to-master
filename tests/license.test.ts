import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { deactivateLicense, getLicenseStatus } from "../src/license/manager.js";

const origEnvKey = process.env.SLOP_TO_MASTER_LICENSE_KEY;
const origEnvFile = process.env.SLOP_TO_MASTER_LICENSE_FILE;
const tempDirs: string[] = [];

function makeTempLicenseFile(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "stm-lic-"));
  tempDirs.push(dir);
  return path.join(dir, "license.json");
}

afterEach(() => {
  if (origEnvKey === undefined) delete process.env.SLOP_TO_MASTER_LICENSE_KEY;
  else process.env.SLOP_TO_MASTER_LICENSE_KEY = origEnvKey;

  if (origEnvFile === undefined) delete process.env.SLOP_TO_MASTER_LICENSE_FILE;
  else process.env.SLOP_TO_MASTER_LICENSE_FILE = origEnvFile;

  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("license manager", () => {
  it("defaults to Free tier when no license is present", () => {
    delete process.env.SLOP_TO_MASTER_LICENSE_KEY;
    process.env.SLOP_TO_MASTER_LICENSE_FILE = makeTempLicenseFile();
    const status = getLicenseStatus();
    expect(status.isPro).toBe(false);
    expect(status.source).toBe("none");
  });

  it("unlocks Pro tier via SLOP_TO_MASTER_LICENSE_KEY env var", () => {
    process.env.SLOP_TO_MASTER_LICENSE_KEY = "STM-PRO-TEST-123456";
    const status = getLicenseStatus();
    expect(status.isPro).toBe(true);
    expect(status.source).toBe("env");
  });

  it("reads valid stored license file and rejects expired licenses", () => {
    delete process.env.SLOP_TO_MASTER_LICENSE_KEY;
    const licFile = makeTempLicenseFile();
    process.env.SLOP_TO_MASTER_LICENSE_FILE = licFile;

    fs.writeFileSync(
      licFile,
      JSON.stringify({
        keyMask: "STM-...1234",
        keyHash: "abc123",
        provider: "polar",
        tier: "pro",
        validatedAt: new Date().toISOString(),
        expiresAt: null,
      })
    );
    expect(getLicenseStatus().isPro).toBe(true);

    // Expired license is rejected
    fs.writeFileSync(
      licFile,
      JSON.stringify({
        keyMask: "STM-...1234",
        keyHash: "abc123",
        provider: "polar",
        tier: "pro",
        validatedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() - 60_000).toISOString(),
      })
    );
    expect(getLicenseStatus().isPro).toBe(false);

    expect(deactivateLicense()).toBe(true);
    expect(deactivateLicense()).toBe(false);
  });
});
