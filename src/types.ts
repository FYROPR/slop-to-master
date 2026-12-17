export type Archetype =
  | "greenfield"
  | "feature"
  | "ui"
  | "bugfix"
  | "api"
  | "refactor"
  | "game"
  | "video"
  | "image"
  | "ai_agent"
  | "saas"
  | "mobile"
  | "security"
  | "devops"
  | "database"
  | "automation"
  | "chrome_ext"
  | "desktop"
  | "cli_tool";

export type DomainPlatform =
  | "roblox"
  | "blender"
  | "roblox_blender"
  | "unity"
  | "godot"
  | "web_3d"
  | "remotion"
  | "ffmpeg"
  | "manim"
  | "image_gen"
  | "ai_sdk"
  | "saas_stack"
  | "mobile_app"
  | "security_hardening"
  | "devops_cloud"
  | "database_layer"
  | "automation_etl"
  | "chrome_ext"
  | "desktop_app"
  | "web"
  | "backend"
  | "cli"
  | "general";

export type PackageManager =
  | "npm"
  | "pnpm"
  | "yarn"
  | "bun"
  | "pip"
  | "poetry"
  | "cargo"
  | "go"
  | "unknown";

export interface WorkspaceContext {
  rootPath: string;
  exists: boolean;
  isGreenfield: boolean;
  projectName: string;
  languages: string[];
  frameworks: string[];
  packageManager: PackageManager;
  scripts: Record<string, string>;
  topLevelEntries: string[];
  fileTree: string[];
  hasGit: boolean;
  hasTests: boolean;
  scanDurationMs: number;
  notes: string[];
}

export interface PromptContradiction {
  id: string;
  summary: string;
  quoteA: string;
  quoteB: string;
  suggestedResolution: string;
}

export interface BuzzwordTranslation {
  phrase: string;
  engineeringMeaning: string;
}

export interface PromptDiagnostics {
  platform: DomainPlatform;
  contradictions: PromptContradiction[];
  scopeItems: string[];
  isScopeOverloaded: boolean;
  buzzwordTranslations: BuzzwordTranslation[];
  explicitAntiSlop: boolean;
  needsImprovementTriage: boolean;
  needsFunctionalBackend: boolean;
  isSecurityCritical: boolean;
  extractedSystems: Record<string, string[]>;
}

export interface ClarityBreakdown {
  score: number;
  hasConcreteGoal: boolean;
  hasScopeOrFiles: boolean;
  hasConstraintsOrEdgeCases: boolean;
  hasUxOrDataDetails: boolean;
  hasVerificationCriteria: boolean;
  penalties: string[];
  missingSignals: string[];
}

export interface ClarifyingQuestion {
  id: string;
  question: string;
  options: string[];
  reason: string;
}

export interface Playbook {
  id: Archetype;
  title: string;
  role: string;
  summary: string;
  seniorChecklist: string[];
  defaultConstraints: string[];
  defaultDoneWhen: string[];
  stopRules: string[];
}

export interface TranslationResult {
  status: "needs_clarification" | "ready" | "already_clear";
  archetype: Archetype;
  platform: DomainPlatform;
  clarity: ClarityBreakdown;
  diagnostics: PromptDiagnostics;
  workspace: WorkspaceContext;
  questions: ClarifyingQuestion[];
  masterPrompt: string;
  aiDirective: string;
}

export interface TranslateOptions {
  prompt: string;
  workspacePath?: string;
  skipQuestions?: boolean;
  answers?: Record<string, string>;
}

export type IdeTarget = "cursor" | "claude" | "codex" | "vscode" | "windsurf" | "antigravity";

export interface InstallAction {
  ide: IdeTarget;
  filePath: string;
  action: "created" | "updated" | "unchanged";
  description: string;
}
