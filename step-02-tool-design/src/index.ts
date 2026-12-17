import { createMcpHandler } from "agents/mcp/server";
import { McpServer } from "@modelcontextprotocol/server";
import { env as workerEnv } from "cloudflare:workers";
import { z } from "zod";

const NOTE_TAGS = ["general", "follow-up", "pricing", "order"] as const;
type NoteTag = (typeof NOTE_TAGS)[number];

interface StockroomNote {
  id: string;
  customer: string;
  title: string;
  body: string;
  tag: NoteTag;
  followUp?: string;
  createdAt: string;
}

interface NoteSummary {
  id: string;
  customer: string;
  title: string;
  tag: NoteTag;
  followUp?: string;
  createdAt: string;
}

const INDEX_KEY = "stockroom:notes:index";

function noteKey(id: string): string {
  return `stockroom:note:${id}`;
}

function getNotesKv(): KVNamespace | undefined {
  return (workerEnv as unknown as Env).NOTES;
}

async function getNoteIds(kv: KVNamespace): Promise<string[]> {
  const raw = await kv.get(INDEX_KEY, "json");
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.filter((item): item is string => typeof item === "string");
}

async function saveNoteIds(kv: KVNamespace, ids: string[]): Promise<void> {
  await kv.put(INDEX_KEY, JSON.stringify(ids));
}

function makeNoteId(customer: string, title: string): string {
  const slugBase = `${customer}-${title}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 28);
  const shortCode = Math.random().toString(36).slice(2, 7);
  return `${slugBase || "note"}-${shortCode}`;
}

function recoverableError(message: string) {
  return {
    isError: true,
    content: [{ type: "text" as const, text: message }],
  };
}

function createServer() {
  const server = new McpServer({
    name: "learn-mcp-step-02",
    version: "1.0.0",
  });

  server.registerTool(
    "list_notes",
    {
      description:
        "Use this when the user asks to list, browse, view, or check existing Stockroom customer or sales account notes, optionally filtered by customer name.",
      inputSchema: {
        customer: z
          .string()
          .trim()
          .min(1)
          .max(100)
          .optional()
          .describe("Optional customer or account name filter, e.g. 'Karachi Foods'."),
        limit: z
          .enum(["5", "10", "20", "50"])
          .optional()
          .default("20")
          .describe("Maximum number of note summaries to return. Defaults to '20'."),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ customer, limit }) => {
      const kv = getNotesKv();
      if (!kv) {
        return recoverableError(
          "Storage binding 'NOTES' is not available on this worker. Check wrangler.jsonc KV configuration."
        );
      }

      const maxItems = Number(limit);
      const ids = await getNoteIds(kv);
      const notes: StockroomNote[] = [];

      for (const id of ids) {
        const stored = await kv.get<StockroomNote>(noteKey(id), "json");
        if (stored) {
          notes.push(stored);
        }
      }

      const customerQuery = customer?.toLowerCase();
      const filtered = customerQuery
        ? notes.filter((n) => n.customer.toLowerCase().includes(customerQuery))
        : notes;

      const sliced = filtered.slice(0, maxItems);
      const summaries: NoteSummary[] = sliced.map(
        ({ id, customer: noteCustomer, title, tag, followUp, createdAt }) => ({
          id,
          customer: noteCustomer,
          title,
          tag,
          followUp,
          createdAt,
        })
      );

      const summaryText =
        summaries.length === 0
          ? customer
            ? `No notes found matching customer "${customer}". Try list_notes without a customer filter or create_note to add one.`
            : "No notes saved yet. Use create_note to log a customer or sales note."
          : `Found ${summaries.length} note(s)${customer ? ` for "${customer}"` : ""}: ` +
            summaries.map((n) => `[${n.id}] ${n.customer} — ${n.title} (${n.tag})`).join("; ");

      return {
        content: [{ type: "text", text: summaryText }],
        structuredContent: {
          count: summaries.length,
          filterCustomer: customer ?? null,
          notes: summaries,
        },
      };
    }
  );

  server.registerTool(
    "get_note",
    {
      description:
        "Use this when the user asks to read, open, or inspect the full details and body of one specific note by its note ID.",
      inputSchema: {
        id: z
          .string()
          .trim()
          .min(1, "Note ID is required.")
          .max(120)
          .describe("Exact note ID returned by list_notes or create_note."),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ id }) => {
      const kv = getNotesKv();
      if (!kv) {
        return recoverableError(
          "Storage binding 'NOTES' is not available on this worker. Check wrangler.jsonc KV configuration."
        );
      }

      const note = await kv.get<StockroomNote>(noteKey(id), "json");
      if (!note) {
        return recoverableError(
          `No note found with id "${id}". Call list_notes first to find a valid note ID.`
        );
      }

      const summaryText = `Note [${note.id}] for ${note.customer} — "${note.title}" (${note.tag}): ${note.body}${
        note.followUp ? ` | Follow-up: ${note.followUp}` : ""
      }`;

      return {
        content: [{ type: "text", text: summaryText }],
        structuredContent: {
          note,
        },
      };
    }
  );

  server.registerTool(
    "create_note",
    {
      description:
        "Use this when a sales rep or user wants to record, log, or save a new Stockroom customer or account note (such as a call summary, price list request, or follow-up).",
      inputSchema: {
        customer: z
          .string()
          .trim()
          .min(1, "Customer name is required.")
          .max(100, "Customer name must be 100 characters or fewer.")
          .describe("Customer or account name, e.g. 'Karachi Foods'."),
        title: z
          .string()
          .trim()
          .min(1, "Note title is required.")
          .max(140, "Title must be 140 characters or fewer.")
          .describe("Short summary headline for the note, e.g. 'Friday price list request'."),
        body: z
          .string()
          .trim()
          .min(1, "Note body is required.")
          .max(2000, "Note body must be 2000 characters or fewer.")
          .describe("Detailed note content, call notes, or action items."),
        tag: z
          .enum(NOTE_TAGS)
          .optional()
          .default("general")
          .describe("Category tag for the note: 'general', 'follow-up', 'pricing', or 'order'."),
        followUp: z
          .string()
          .trim()
          .max(120)
          .optional()
          .describe("Optional reminder or next action timing, e.g. 'Send price list by Friday'."),
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false,
      },
    },
    async ({ customer, title, body, tag, followUp }) => {
      const kv = getNotesKv();
      if (!kv) {
        return recoverableError(
          "Storage binding 'NOTES' is not available on this worker. Check wrangler.jsonc KV configuration."
        );
      }

      const id = makeNoteId(customer, title);
      const createdNote: StockroomNote = {
        id,
        customer,
        title,
        body,
        tag,
        followUp: followUp || undefined,
        createdAt: new Date().toISOString(),
      };

      await kv.put(noteKey(id), JSON.stringify(createdNote));

      const existingIds = await getNoteIds(kv);
      const updatedIds = [id, ...existingIds.filter((existing) => existing !== id)];
      await saveNoteIds(kv, updatedIds);

      const summaryText = `Created note [${createdNote.id}] for ${createdNote.customer}: "${createdNote.title}" (${createdNote.tag}).`;

      return {
        content: [{ type: "text", text: summaryText }],
        structuredContent: {
          note: createdNote,
        },
      };
    }
  );

  server.registerTool(
    "delete_note",
    {
      description:
        "Use this when the user explicitly asks to delete or remove an existing note by its note ID. Confirm the exact note ID first if unsure.",
      inputSchema: {
        id: z
          .string()
          .trim()
          .min(1, "Note ID is required to delete a note.")
          .max(120)
          .describe("Exact note ID to delete. Use list_notes first if you do not have the ID."),
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: true,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ id }) => {
      const kv = getNotesKv();
      if (!kv) {
        return recoverableError(
          "Storage binding 'NOTES' is not available on this worker. Check wrangler.jsonc KV configuration."
        );
      }

      const existing = await kv.get<StockroomNote>(noteKey(id), "json");
      if (!existing) {
        return recoverableError(
          `Cannot delete: no note found with id "${id}". Call list_notes to verify existing note IDs.`
        );
      }

      await kv.delete(noteKey(id));

      const ids = await getNoteIds(kv);
      await saveNoteIds(
        kv,
        ids.filter((item) => item !== id)
      );

      const summaryText = `Deleted note [${id}] ("${existing.title}" for ${existing.customer}).`;

      return {
        content: [{ type: "text", text: summaryText }],
        structuredContent: {
          deletedId: id,
          customer: existing.customer,
          title: existing.title,
        },
      };
    }
  );

  return server;
}

const handler = createMcpHandler(createServer, { route: "/mcp" });

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    return handler(request, env, ctx);
  },
};
