import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "list_consultation_requests",
  title: "List consultation requests",
  description:
    "List customer consultation/booking leads (諮詢預約). Requires an admin account; non-admins see nothing.",
  inputSchema: {
    limit: z.number().int().optional().describe("Max rows to return (default 20)."),
    status: z.string().optional().describe("Optional status filter, e.g. new or contacted."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ limit, status }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("consultation_requests")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(Math.min(Math.max(limit ?? 20, 1), 100));
    if (status) query = query.eq("status", status);
    const { data, error } = await query;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    if (!data?.length) {
      return {
        content: [{ type: "text", text: "No consultation requests visible for this account." }],
        structuredContent: { requests: [] },
      };
    }
    return {
      content: [{ type: "text", text: JSON.stringify(data) }],
      structuredContent: { requests: data },
    };
  },
});
