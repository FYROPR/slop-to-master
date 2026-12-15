import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { listPlaybooks } from "./engine/playbooks.js";
import { translatePrompt } from "./engine/translator.js";
import { scanWorkspace } from "./scanner/workspace.js";
import type { TranslationResult } from "./types.js";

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
      prompt: z.string().min(1).describe("The user's raw prompt exactly as written."),
      workspacePath: z
        .string()
        .optional()
        .describe("Absolute path to the user's project workspace (defaults to current working directory)."),
      skipQuestions: z
        .boolean()
        .optional()
        .describe("Set true to skip clarifying questions and generate a ready-to-execute Master Prompt immediately."),
    },
    async ({ prompt, workspacePath, skipQuestions }) => {
      const result = translatePrompt({ prompt, workspacePath, skipQuestions });
      return {
        content: [
          {
            type: "text",
            text: formatTranslationText(result),
          },
        ],
      };
    }
  );

  server.tool(
    "refine_with_answers",
    "Locks in the final Master Prompt Contract after the user answers clarifying questions from `translate_prompt`.",
    {
      prompt: z.string().min(1).describe("The user's original raw prompt."),
      answers: z
        .record(z.string(), z.string())
        .describe("Map of question id (or short topic) to the user's chosen answer."),
      workspacePath: z
        .string()
        .optional()
        .describe("Absolute path to the user's project workspace."),
    },
    async ({ prompt, answers, workspacePath }) => {
      const result = translatePrompt({
        prompt,
        workspacePath,
        answers,
        skipQuestions: true,
      });
      return {
        content: [
          {
            type: "text",
            text: formatTranslationText(result),
          },
        ],
      };
    }
  );

  server.tool(
    "scan_project",
    "Performs a fast, read-only, secret-safe scan of a workspace to inspect tech stack, scripts, and top-level structure.",
    {
      workspacePath: z
        .string()
        .optional()
        .describe("Absolute path to the project directory to scan."),
    },
    async ({ workspacePath }) => {
      const snapshot = scanWorkspace(workspacePath);
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(snapshot, null, 2),
          },
        ],
      };
    }
  );

  server.tool(
    "list_playbooks",
    "Lists all built-in senior-developer engineering playbooks used by the Slop-to-Master Translator.",
    {},
    async () => {
      const playbooks = listPlaybooks().map((p) => ({
        id: p.id,
        title: p.title,
        role: p.role,
        summary: p.summary,
      }));
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(playbooks, null, 2),
          },
        ],
      };
    }
  );

  server.prompt(
    "master",
    "Upgrade a rough/sloppy coding request into a senior-developer Master Prompt and execute it cleanly.",
    {
      request: z.string().describe("Your rough idea or sloppy prompt."),
    },
    async ({ request }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: [
              `Use the \`translate_prompt\` tool from the \`slop-to-master\` MCP server on this request:`,
              `> ${request}`,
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
