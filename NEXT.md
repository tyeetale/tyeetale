# NEXT

## Plan/spec status (audited 2026-11-27 against the code)

| Spec / plan (`docs/superpowers/`) | Item | Status |
|---|---|---|
| site-redesign | Homepage sections, project pages, QR, llms.txt, theme toggle, SEO, archive folder | Done (rebuilt on Astro instead of the planned Vite SPA) |
| site-redesign | Analytics, notes (listed as out of scope) | Done anyway (Vercel Analytics, `/notes`) |
| copy-and-graph | MDX rewrites with `topics` / `connections` frontmatter | Done |
| copy-and-graph | `/graph` page, footer link, force layout, drag/zoom | Done |
| copy-and-graph | Graph built from MDX frontmatter | Done in this branch (was hard-coded duplicate in `graph.ts`) |
| copy-and-graph | Hover highlights connections, topic labels on hover | Done in this branch |
| graph-v2 | Sidebar panel, close via X | Done; background click + Esc to close added in this branch |
| graph-v2 | Search dims non-matches | Done; "nothing matched" now dims everything (used to light everything) |
| graph-v2 | Enter / click a search result centers the node | Done in this branch |
| graph-v2 | Sidebar links focus the clicked node in the graph | Done in this branch |
| graph-v2 | Topic filter (union) + connection-based sizing | Done |
| graph-v2 | AI chat UI + worker | Partial: works, but the worker returns the whole reply (no streaming), has no rate limit, and allows CORS from `*` |
| graph-v2 | Mobile bottom sheet / interactive graph | Not started; replaced by a list fallback (rows are now links) |

## Next steps

1. **Rate-limit and scope CORS on the worker.** Add a Workers rate-limit binding (10 req/min per IP for `/chat`, per spec) and restrict `Access-Control-Allow-Origin` to `https://tyeetale.vercel.app` + localhost. Verify: `cd workers/graph-chat && bun run dev`, then 11 quick `curl -XPOST localhost:8787/chat -d '{"message":"hi"}'` calls; the 11th returns 429.
2. **Stream chat replies.** Call `env.AI.run(..., { stream: true })` and pipe the SSE tokens to the client; `GraphChat.tsx` already reads the body incrementally. Verify: in `wrangler dev`, `curl -N` shows tokens arriving over time; on `/graph` the response grows while "Thinking..." is gone.
3. **Fix the pre-existing type error** in `src/components/tools/TodoApp.tsx` (`Theme` must be a type-only import) and add `astro check` / `tsc --noEmit` as a script. Verify: `bunx tsc --noEmit -p .` exits 0.
4. **Move the worker URL to config.** Replace the four hard-coded `graph-chat.thomasyee28.workers.dev` URLs with one `PUBLIC_WORKER_URL` env var (Astro `import.meta.env`). Verify: `bun run build` with and without the var; `grep -r workers.dev dist/` shows the expected host.
5. **Repo hygiene.** Root has tracked binaries unrelated to the site (`Apple Developer Program License Agreement.pdf`, `tyeetale design services contract cover.pages`, `.superpowers/brainstorm/*` with `server.pid`). Verify after owner OK: `git ls-files | grep -vE '^(src|public|docs|workers)/'` lists only config files.
6. **Mobile graph decision** (see questions). If yes, render the canvas on mobile with the sidebar as a bottom sheet (60% height) and horizontally scrolling filters. Verify: browser at 390x844, tap a node, sheet opens, background tap closes it.

## Open questions for owner

- Mobile `/graph`: keep the list fallback you added in `52675b7`, or build the interactive bottom-sheet version from the graph-v2 spec?
- The graph sidebar now shows each MDX project's frontmatter `tagline` (e.g. Metaphor3D "AI 3D Generated Assets") instead of the short descriptions that were duplicated in `graph.ts` ("AI-generated 3D mesh assets"). OK, or should the graph use the homepage descriptions?
- Can the PDF / `.pages` contract files and `.superpowers/brainstorm` artifacts be removed from the repo?
- Should the chat stay anonymous and open to everyone, or be limited (rate limit, origin check) before more traffic arrives?
