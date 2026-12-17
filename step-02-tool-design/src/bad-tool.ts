import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

/**
 * Deliberately poorly designed tool kept outside the production server for comparison.
 * Anti-patterns demonstrated here:
 * - Vague name ("do_note_thing") that does not match how sales reps ask for tasks
 * - Missing/vague description so the model lacks selection cues
 * - Overly loose schema (accepts arbitrary/unconstrained values instead of enums/bounds)
 * - No safety annotations (readOnlyHint / destructiveHint) or structured output
 */
export function registerBadNoteTool(server: McpServer) {
  server.registerTool(
    "do_note_thing",
    {
      description: "Does stuff with notes.",
      inputSchema: {
        input: z.any().optional(),
        mode: z.string().optional(),
      },
    },
    async ({ input, mode }) => {
      return {
        content: [
          {
            type: "text",
            text: `Ran mode=${String(mode ?? "unknown")} with input=${JSON.stringify(input ?? null)}`,
          },
        ],
      };
    }
  );
}
