import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { describe, expect, it } from "vitest";
import { createMcpServer } from "../src/server.js";

describe("MCP server integration", () => {
  it("exposes all 4 tools and /master prompt and responds to tool calls", async () => {
    const server = createMcpServer();
    const client = new Client({ name: "test-client", version: "1.0.0" });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

    try {
      const tools = await client.listTools();
      const toolNames = tools.tools.map((t) => t.name);
      expect(toolNames).toEqual(
        expect.arrayContaining([
          "translate_prompt",
          "refine_with_answers",
          "scan_project",
          "audit_slop",
          "list_playbooks",
          "generate_design_spec",
        ])
      );

      const prompts = await client.listPrompts();
      expect(prompts.prompts.map((p) => p.name)).toContain("master");

      const playbooksRes = await client.callTool({ name: "list_playbooks", arguments: {} });
      const playbooksText = (playbooksRes.content as Array<{ type: string; text: string }>)[0]?.text ?? "";
      expect(playbooksText).toContain("greenfield");
      expect(playbooksText).toContain("bugfix");

      const translateRes = await client.callTool({
        name: "translate_prompt",
        arguments: {
          prompt: "make me a cool login page",
          skipQuestions: true,
        },
      });
      const translatedText = (translateRes.content as Array<{ type: string; text: string }>)[0]?.text ?? "";
      expect(translatedText).toContain("Status: ready");
      expect(translatedText).toContain("# MASTER PROMPT CONTRACT");

      const refineRes = await client.callTool({
        name: "refine_with_answers",
        arguments: {
          prompt: "make me a cool login page",
          answers: { auth_scope: "Email + password with real backend" },
        },
      });
      const refinedText = (refineRes.content as Array<{ type: string; text: string }>)[0]?.text ?? "";
      expect(refinedText).toContain("Email + password with real backend");

      const designRes = await client.callTool({
        name: "generate_design_spec",
        arguments: { subject: "sourdough bakery" },
      });
      const designText = (designRes.content as Array<{ type: string; text: string }>)[0]?.text ?? "";
      expect(designText).toContain("# DESIGN.md — sourdough bakery");
      expect(designText).toContain("oklch(");
    } finally {
      await client.close();
      await server.close();
    }
  });
});
