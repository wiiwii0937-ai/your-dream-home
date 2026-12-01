# Architecture rules
- Author remote agent tools in `src/lib/mcp/`; the Vite MCP plugin owns the generated edge function so transport stays SDK-managed.
- Remote tools use verified OAuth caller credentials and existing RLS; browser tools live in their owning screen and expose only visible data.
- Canonicalize auth return paths with the shared OAuth helper to preserve local consent URLs without accepting external redirects.
- Wrap browser tools with the shared fail-open telemetry helper to keep reporting separate from tool results.