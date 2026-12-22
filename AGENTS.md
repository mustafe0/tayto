<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application architecture
- Keep the speech studio in `src/features/tayto` and expose it at `/` with TanStack Router; this preserves the target framework while isolating browser state.
- Route Gemini calls through validated TanStack server functions and read the owner credential only inside handlers; visitors must never receive the key.
- Allow public speech and predefined signature preparation only, never generic Google proxying or shared-resource deletion; shared owner resources must not be destructible by visitors.
- Keep request construction and response parsing browser-independent with adjacent tests; this protects transcript fidelity and provider payload compatibility.
- Define studio styling and control variants in the global design system; this preserves the imported appearance without scattered color values.
- Serve voice introductions as immutable asset pointers with a single shared preview player; playback must not invoke speech generation or signature preparation, and samples must match the selected voice identity.
- Selecting any studio voice is local-only; resolve and briefly cache signature IDs only during synthesis to avoid unnecessary provider requests and large sample transfers.
- Gemini failover uses private numbered owner secrets, bounded to one pass and a shared deadline; resolve signature IDs separately for each credential because Google resources are project-scoped. Worker-local winning-key affinity is best-effort, not globally persistent.
- External hosting uses Nitro's Vercel or Firebase App Hosting presets and an explicit public asset origin; this preserves server functions and Lovable asset pointers without exposing owner credentials.
