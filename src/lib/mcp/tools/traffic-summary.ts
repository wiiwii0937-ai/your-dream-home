import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "traffic_summary",
  title: "Traffic summary",
  description:
    "Summarize recent visitor activity: page views, unique sessions, top pages, top click targets and top regions. Requires an admin account.",
  inputSchema: {
    days: z.number().int().optional().describe("How many past days to include (default 7)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ days }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    const window = Math.min(Math.max(days ?? 7, 1), 90);
    const since = new Date(Date.now() - window * 86_400_000).toISOString();
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("user_activity_logs")
      .select("action_type,page_path,click_target,session_id,city,region,duration_seconds")
      .gte("created_at", since)
      .limit(5000);
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };

    const rows = data ?? [];
    const tally = (key: (r: typeof rows[number]) => string | null | undefined) => {
      const map = new Map<string, number>();
      for (const r of rows) {
        const k = key(r);
        if (!k) continue;
        map.set(k, (map.get(k) ?? 0) + 1);
      }
      return [...map.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([name, count]) => ({ name, count }));
    };

    const summary = {
      days: window,
      page_views: rows.filter((r) => r.action_type === "page_view").length,
      clicks: rows.filter((r) => r.action_type === "click").length,
      unique_sessions: new Set(rows.map((r) => r.session_id)).size,
      top_pages: tally((r) => (r.action_type === "page_view" ? r.page_path : null)),
      top_click_targets: tally((r) => (r.action_type === "click" ? r.click_target : null)),
      top_regions: tally((r) => r.city ?? r.region),
    };

    return {
      content: [{ type: "text", text: JSON.stringify(summary) }],
      structuredContent: summary,
    };
  },
});
