## Slop-to-Master Auto-Translator (MCP)

When the `slop-to-master` MCP server is available and the user sends a short, casual, vague, or underspecified coding or 3D/game request:

1. **Before editing any files**, call the `translate_prompt` tool from `slop-to-master` with the user's raw prompt and the current workspace path.
2. If `translate_prompt` returns `status: "needs_clarification"`, ask the user those 1–3 concise multiple-choice questions first. Once they reply, call `refine_with_answers` to lock the Master Prompt Contract.
3. Once the status is `ready` (or `already_clear`), execute the Master Prompt Contract end-to-end—inspecting existing files first, implementing cleanly, and running the `VERIFY` checks and `FINAL SELF-AUDIT` before reporting back.
