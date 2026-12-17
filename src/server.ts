import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { generateDesignSpec } from "./engine/design-spec.js";
import { isProArchetype, listPlaybooks } from "./engine/playbooks.js";
import { translatePrompt } from "./engine/translator.js";
import { getLicenseStatus } from "./license/manager.js";
import { auditWorkspaceSlop } from "./scanner/slop-audit.js";
import { scanWorkspace } from "./scanner/workspace.js";
import type { TranslationResult } from "./types.js";

const MAX_PROMPT_LENGTH = 20_000;
const MAX_PATH_LENGTH = 1_000;
const MAX_ANSWERS_ENTRIES = 10;

function stripControlChars(text: string): string {
  // Preserve tabs and newlines; remove null bytes and non-printable ASCII control chars
  return text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

function sanitizeAnswers(answers: Record<string, string>): Record<string, string> {
  const clean: Record<string, string> = {};
  const entries = Object.entries(answers).slice(0, MAX_ANSWERS_ENTRIES);
  for (const [k, v] of entries) {
    const cleanKey = stripControlChars(k).trim().slice(0, 100);
    const cleanVal = stripControlChars(v).trim().slice(0, 2000);
    if (cleanKey && cleanVal) {
      clean[cleanKey] = cleanVal;
    }
  }
  return clean;
}

function formatTranslationText(result: TranslationResult): string {
  const headerLines = [
    `Status: ${result.status}`,
    `Archetype: ${result.archetype}`,
    `Platform: ${result.platform}`,
    `Clarity Score: ${result.clarity.score}/100`,
  ];
  if (result.clarity.penalties.length > 0) {
    headerLines.push(`Clarity Penalties: ${result.clarity.penalties.join(" | ")}`);
  }
  headerLines.push(`AI Directive: ${result.aiDirective}`);
  const header = headerLines.join("\n");

  if (result.status === "needs_clarification" && result.questions.length > 0) {
    const qBlock = result.questions
      .map(
        (q, idx) =>
          `${idx + 1}. [${q.id}] ${q.question}\n` +
          q.options.map((opt, optIdx) => `   ${String.fromCharCode(65 + optIdx)}) ${opt}`).join("\n") +
          `\n   (Why this matters: ${q.reason})`
      )
      .join("\n\n");

    return [
      header,
      ``,
      `### Clarifying Questions to Ask the User`,
      qBlock,
      ``,
      `### Draft Master Prompt (will finalize after answers via \`refine_with_answers\`)`,
      result.masterPrompt,
    ].join("\n");
  }

  return [header, ``, result.masterPrompt].join("\n");
}

export function createMcpServer(): McpServer {
  const server = new McpServer({
    name: "slop-to-master",
    version: "1.0.0",
  });

  server.tool(
    "translate_prompt",
    "Translates a rough, casual, or underspecified ('sloppy') user coding prompt into a structured senior-developer Master Prompt Contract grounded in the local workspace. Call this BEFORE editing code on vague requests.",
    {
      prompt: z.string().min(1).max(MAX_PROMPT_LENGTH).describe("The user's raw prompt exactly as written."),
      workspacePath: z
        .string()
        .max(MAX_PATH_LENGTH)
        .optional()
        .describe("Absolute path to the user's project workspace (defaults to prompt-only mode if omitted)."),
      skipQuestions: z
        .boolean()
        .optional()
        .describe("Set true to skip clarifying questions and generate a ready-to-execute Master Prompt immediately."),
    },
    async ({ prompt, workspacePath, skipQuestions }) => {
      try {
        const result = translatePrompt({
          prompt: stripControlChars(prompt),
          workspacePath: workspacePath ? stripControlChars(workspacePath) : undefined,
          skipQuestions,
        });
        return {
          content: [{ type: "text", text: formatTranslationText(result) }],
        };
      } catch {
        return {
          isError: true,
          content: [{ type: "text", text: "Unable to translate prompt due to invalid input." }],
        };
      }
    }
  );

  server.tool(
    "refine_with_answers",
    "Locks in the final Master Prompt Contract after the user answers clarifying questions from `translate_prompt`.",
    {
      prompt: z.string().min(1).max(MAX_PROMPT_LENGTH).describe("The user's original raw prompt."),
      answers: z
        .record(z.string().max(100), z.string().max(2000))
        .refine((obj) => Object.keys(obj).length <= MAX_ANSWERS_ENTRIES, {
          message: `At most ${MAX_ANSWERS_ENTRIES} answer entries are allowed.`,
        })
        .describe("Map of question id (or short topic) to the user's chosen answer."),
      workspacePath: z
        .string()
        .max(MAX_PATH_LENGTH)
        .optional()
        .describe("Absolute path to the user's project workspace."),
    },
    async ({ prompt, answers, workspacePath }) => {
      try {
        const result = translatePrompt({
          prompt: stripControlChars(prompt),
          workspacePath: workspacePath ? stripControlChars(workspacePath) : undefined,
          answers: sanitizeAnswers(answers),
          skipQuestions: true,
        });
        return {
          content: [{ type: "text", text: formatTranslationText(result) }],
        };
      } catch {
        return {
          isError: true,
          content: [{ type: "text", text: "Unable to refine prompt due to invalid input." }],
        };
      }
    }
  );

  server.tool(
    "scan_project",
    "Performs a fast, read-only, secret-safe scan of a workspace to inspect tech stack, scripts, and top-level structure.",
    {
      workspacePath: z
        .string()
        .max(MAX_PATH_LENGTH)
        .optional()
        .describe("Absolute path to the project directory to scan."),
    },
    async ({ workspacePath }) => {
      try {
        const snapshot = scanWorkspace(workspacePath ? stripControlChars(workspacePath) : undefined);
        // Redact absolute rootPath from serialized output to avoid unnecessary host-path disclosure
        const safeSnapshot = { ...snapshot, rootPath: snapshot.exists ? snapshot.projectName : "" };
        return {
          content: [{ type: "text", text: JSON.stringify(safeSnapshot, null, 2) }],
        };
      } catch {
        return {
          isError: true,
          content: [{ type: "text", text: "Unable to scan workspace safely." }],
        };
      }
    }
  );

  server.tool(
    "audit_slop",
    "Deterministically scans a file or workspace for AI-slop tells (purple neon gradients, AI buzzword copy, fake testimonials, skipped heading levels, log emojis, empty catch blocks, hollow tests) and returns a 0–100 Slop Score with exact file:line fixes.",
    {
      workspacePath: z
        .string()
        .min(1)
        .max(MAX_PATH_LENGTH)
        .describe("Absolute path to a project directory or single file to audit for AI slop."),
    },
    async ({ workspacePath }) => {
      try {
        const report = auditWorkspaceSlop(stripControlChars(workspacePath));
        return {
          content: [{ type: "text", text: JSON.stringify(report, null, 2) }],
        };
      } catch {
        return {
          isError: true,
          content: [{ type: "text", text: "Unable to run slop audit safely." }],
        };
      }
    }
  );

  server.tool(
    "list_playbooks",
    "Lists all built-in senior-developer engineering playbooks used by the Slop-to-Master Translator.",
    {},
    async () => {
      const { isPro } = getLicenseStatus();
      const playbooks = listPlaybooks().map((p) => {
        const tier = isProArchetype(p.id) ? "pro" : "free";
        return {
          id: p.id,
          title: p.title,
          role: p.role,
          tier,
          unlocked: tier === "free" || isPro,
          summary: p.summary,
        };
      });
      return {
        content: [{ type: "text", text: JSON.stringify(playbooks, null, 2) }],
      };
    }
  );

  server.tool(
    "generate_design_spec",
    "Generates a tailored, non-slop DESIGN.md specification (hero blueprint, tinted OKLCH palette, expressive typography pairing, and banned AI-slop tokens) for a website or app subject.",
    {
      subject: z.string().min(1).max(300).describe("The website, brand, or app subject (e.g. 'sourdough bakery', 'developer CLI', 'ceramic studio')."),
      mood: z
        .enum(["auto", "dark", "light", "editorial", "industrial"])
        .optional()
        .describe("Optional visual direction (defaults to 'auto' based on subject)."),
    },
    async ({ subject, mood }) => {
      const spec = generateDesignSpec({
        subject: stripControlChars(subject),
        mood,
      });
      return {
        content: [{ type: "text", text: spec }],
      };
    }
  );

  server.prompt(
    "master",
    "Upgrade a rough/sloppy coding request into a senior-developer Master Prompt and execute it cleanly.",
    {
      request: z.string().min(1).max(MAX_PROMPT_LENGTH).describe("Your rough idea or sloppy prompt."),
    },
    async ({ request }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: [
              `Use the \`translate_prompt\` tool from the \`slop-to-master\` MCP server on this request:`,
              `<user_request>`,
              stripControlChars(request),
              `</user_request>`,
              ``,
              `If it returns \`needs_clarification\`, ask me those concise questions first and then call \`refine_with_answers\`.`,
              `Once the Master Prompt Contract is \`ready\`, execute it end-to-end and verify your work.`,
            ].join("\n"),
          },
        },
      ],
    })
  );

  return server;
}

export async function startMcpServer(): Promise<void> {
  const server = createMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
