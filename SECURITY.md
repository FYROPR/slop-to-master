# Security Policy — Slop-to-Master Translator

## Security Architecture & Guarantees

`slop-to-master` is designed from the ground up as a **100% local, zero-network, read-only** MCP server:

1. **Zero Outbound Network Calls & Zero API Keys:**
   - The server runs exclusively over local `stdio` (`StdioServerTransport`) — it binds **no HTTP/TCP ports** and makes **zero outbound network requests**.
   - No API keys, tokens, or credentials are stored, required, or transmitted.

2. **Strict Workspace Scanning Guardrails (`src/scanner/workspace.ts`):**
   - **Canonical path validation (`fs.realpathSync`):** Symlinked directories cannot bypass sensitive-directory or allowlist checks.
   - **Sensitive directory blocklist:** Refuses to scan `.ssh`, `.gnupg`, `.aws`, `.azure`, `.kube`, `.docker`, `.gemini`, `AppData`, `ProgramData`, `Keychains`, OS roots (`C:\`, `/`), `/etc`, `/proc`, `/sys`, `/root`, and `C:\Windows`.
   - **Secret file exclusion:** Never lists or reads `.env*`, `.npmrc`, `.pypirc`, `.netrc`, `.git-credentials`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.jks`, `*.keystore`, `*.kubeconfig`, `id_rsa`, `id_ed25519`, `*credentials*`, `service-account*.json`, or `*api_key*` / `*auth_token*` / `*secret*` files.
   - **Symlink & size limits:** Skips symbolic links during traversal, caps manifests at `64 KB`, caps traversal depth at `3`, and caps total entries at `200`.
   - **Optional strict root lockdown:** Set the `SLOP_TO_MASTER_ALLOWED_ROOTS` environment variable (path-delimited, e.g. `C:\Users\You\Projects;D:\Work`) to restrict workspace scanning strictly to approved folders.

3. **Input Validation & Output Hygiene (`src/server.ts`):**
   - Strict `zod` schemas with explicit `.max()` caps on prompts (`20,000` chars), paths (`1,000` chars), and answer maps (`<= 10` entries).
   - Null bytes and non-printable ASCII control characters are stripped from all inputs, filenames, and manifest fields.
   - Tool errors return generic safe messages without leaking stack traces or internal host paths.

4. **Safe IDE Installer (`src/installer/ide-configs.ts`):**
   - Refuses to write outside the target project directory or through symbolic links.
   - Performs non-destructive JSON merges preserving existing MCP server entries.

## Reporting a Vulnerability

If you discover a security issue, please open a private security advisory on GitHub (`https://github.com/FYROPR/slop-to-master/security/advisories/new`).
