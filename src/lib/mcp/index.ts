import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listProjectsTool from "./tools/list-projects";
import getProjectTool from "./tools/get-project";
import listConsultationRequestsTool from "./tools/list-consultation-requests";
import trafficSummaryTool from "./tools/traffic-summary";

const projectRef = import.meta.env.VITE_SUPABASE_PROJECT_ID ?? "project-ref-unset";

export default defineMcp({
  name: "your-dream-home",
  title: "築安心 | Your Dream Home",
  version: "0.1.0",
  instructions:
    "Tools for 築安心 (light steel construction). Use `list_projects` and `get_project` to browse the portfolio (作品搶先看). Use `list_consultation_requests` for customer leads and `traffic_summary` for visitor analytics — both require an admin account.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [listProjectsTool, getProjectTool, listConsultationRequestsTool, trafficSummaryTool],
});
