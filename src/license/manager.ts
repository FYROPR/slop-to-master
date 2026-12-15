import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export type LicenseProvider = "polar" | "lemonsqueezy";

export interface StoredLicense {
  keyMask: string;
  keyHash: string;
  provider: LicenseProvider;
  tier: "pro";
  validatedAt: string;
  expiresAt: string | null;
  customerEmail?: string;
}

export interface LicenseStatus {
  isPro: boolean;
  source: "env" | "file" | "none";
  provider?: LicenseProvider;
  expiresAt?: string | null;
}

function getLicenseFilePath(): string {
  const override = process.env.SLOP_TO_MASTER_LICENSE_FILE;
  if (override && override.trim()) {
    return path.resolve(override);
  }
  return path.join(os.homedir(), ".slop-to-master", "license.json");
}

function maskKey(key: string): string {
  const trimmed = key.trim();
  if (trimmed.length <= 8) return "****";
  return `${trimmed.slice(0, 4)}...${trimmed.slice(-4)}`;
}

async function simpleSha256Hex(input: string): Promise<string> {
  const { createHash } = await import("node:crypto");
  return createHash("sha256").update(input).digest("hex");
}

export function getLicenseStatus(): LicenseStatus {
  const envKey = process.env.SLOP_TO_MASTER_LICENSE_KEY?.trim();
  if (envKey && envKey.length >= 12) {
    return { isPro: true, source: "env" };
  }

  const filePath = getLicenseFilePath();
  if (!fs.existsSync(filePath)) {
    return { isPro: false, source: "none" };
  }

  try {
    const stat = fs.lstatSync(filePath);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 16384) {
      return { isPro: false, source: "none" };
    }
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8")) as Partial<StoredLicense>;
    if (parsed.tier !== "pro" || typeof parsed.keyHash !== "string") {
      return { isPro: false, source: "none" };
    }
    if (parsed.expiresAt && Date.parse(parsed.expiresAt) < Date.now()) {
      return { isPro: false, source: "none" };
    }
    return {
      isPro: true,
      source: "file",
      provider: parsed.provider,
      expiresAt: parsed.expiresAt ?? null,
    };
  } catch {
    return { isPro: false, source: "none" };
  }
}

export async function activateLicense(
  rawKey: string,
  provider: LicenseProvider = "polar",
  organizationId?: string
): Promise<{ ok: boolean; message: string; license?: StoredLicense }> {
  const key = rawKey.trim();
  if (key.length < 12 || key.length > 200) {
    return { ok: false, message: "Invalid license key format." };
  }

  try {
    let valid = false;
    let expiresAt: string | null = null;
    let customerEmail: string | undefined;

    if (provider === "polar") {
      const orgId = organizationId?.trim() || process.env.SLOP_TO_MASTER_POLAR_ORG_ID?.trim();
      if (!orgId) {
        return {
          ok: false,
          message: "Missing Polar organization ID. Pass --org <your-polar-org-id> or set SLOP_TO_MASTER_POLAR_ORG_ID.",
        };
      }
      const res = await fetch("https://api.polar.sh/v1/customer-portal/license-keys/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, organization_id: orgId }),
      });
      if (!res.ok) {
        return { ok: false, message: `License validation failed (HTTP ${res.status}).` };
      }
      const data = (await res.json()) as {
        status?: string;
        expires_at?: string | null;
        customer?: { email?: string };
      };
      valid = data.status === "granted";
      expiresAt = data.expires_at ?? null;
      customerEmail = data.customer?.email;
    } else {
      const res = await fetch("https://api.lemonsqueezy.com/v1/licenses/validate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ license_key: key }),
      });
      if (!res.ok) {
        return { ok: false, message: `License validation failed (HTTP ${res.status}).` };
      }
      const data = (await res.json()) as {
        valid?: boolean;
        license_key?: { status?: string; expires_at?: string | null };
        meta?: { customer_email?: string };
      };
      valid = Boolean(data.valid && data.license_key?.status === "active");
      expiresAt = data.license_key?.expires_at ?? null;
      customerEmail = data.meta?.customer_email;
    }

    if (!valid) {
      return { ok: false, message: "License key is inactive, expired, or invalid." };
    }

    const stored: StoredLicense = {
      keyMask: maskKey(key),
      keyHash: await simpleSha256Hex(key),
      provider,
      tier: "pro",
      validatedAt: new Date().toISOString(),
      expiresAt,
      customerEmail,
    };

    const filePath = getLicenseFilePath();
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, `${JSON.stringify(stored, null, 2)}\n`, { encoding: "utf8", mode: 0o600 });

    return {
      ok: true,
      message: `Slop-to-Master Pro activated (${stored.keyMask}). All Pro playbooks are now unlocked!`,
      license: stored,
    };
  } catch (err) {
    return {
      ok: false,
      message: `Could not reach ${provider} license server: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

export function deactivateLicense(): boolean {
  const filePath = getLicenseFilePath();
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
    return true;
  }
  return false;
}
