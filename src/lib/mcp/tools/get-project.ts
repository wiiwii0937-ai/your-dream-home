import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";

export default defineTool({
  name: "get_project",
  title: "Get project",
  description: "Get one portfolio project by slug, including its gallery images.",
  inputSchema: { slug: z.string().describe("Project slug used in /portfolio/:slug.") },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ slug }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    const supabase = supabaseForUser(ctx);
    const { data: project, error } = await supabase
      .from("project_items")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    if (!project) return { content: [{ type: "text", text: `No project found for slug "${slug}"` }], isError: true };

    const { data: images } = await supabase
      .from("project_images")
      .select("*")
      .eq("project_id", (project as { id: string }).id);

    const payload = { project, images: images ?? [] };
    return {
      content: [{ type: "text", text: JSON.stringify(payload) }],
      structuredContent: payload,
    };
  },
});
