🚀 About Me

Hey there, traveler! My name is Thomas, a builder and systems thinker with a background that blends finance, analytics, and engineering. **I’m obsessed with creating evolving systems by breaking down complexity, scaling ideas, and turning concepts into reality.**

I’ve worn many hats along the way as a founder, designer, and software engineer, and now I’m helping engineers build rockets at Blue Origin, channeling that same curiosity and drive into building humanity’s future in space.

Beyond work, I’m a relentless adventurer, always chasing new experiences, cultures, and perspectives. If you’re into deep dives on food, innovation, or the future of humanity, let’s connect. 🚀🔥

---

## Developer notes

This repo is the source for [tyeetale.vercel.app](https://tyeetale.vercel.app).

**Stack:** [Astro 5](https://astro.build) (static output) with React 19 islands, Tailwind CSS 3, MDX content collections, `react-force-graph-2d` for `/graph`, Vercel Analytics. Package manager: [bun](https://bun.sh).

| Path | What lives there |
|------|------------------|
| `src/pages/` | Routes (`/`, `/projects/[slug]`, `/notes/[slug]`, `/graph`, `/tools`, `/qr`, `/rss.xml`, …) |
| `src/content/projects/*.mdx` | Project write-ups. Frontmatter `topics` / `connections` also feed the `/graph` page |
| `src/content/notes/*.mdx` | Notes |
| `src/data/` | Timeline, links, project lists, and graph building (`graph.ts`, non-MDX graph nodes live here) |
| `src/components/graph/` | `/graph` UI: canvas, search + topic filters, node sidebar, AI chat |
| `public/llms.txt` | Machine-readable profile (footer "machine" toggle) |
| `workers/graph-chat/` | Cloudflare Worker behind the graph chat and AI tools |
| `docs/superpowers/` | Design specs and implementation plans |

### Run

```sh
bun install
bun run dev       # astro dev on http://localhost:4321
bun run test      # bun test for src/data (graph building/filtering)
bun run build     # astro build to dist/
bun run preview   # serve dist/
```

### Deploy

Vercel builds the Astro site (`vercel.json` sets `"framework": "astro"`). Pushing to `main` deploys production, so work on a branch and open a PR.

### graph-chat worker

`workers/graph-chat` is a standalone Cloudflare Worker (Workers AI binding `AI`, KV namespace `URLS`) deployed separately from the site with wrangler:

```sh
cd workers/graph-chat
bun install
bun run dev      # wrangler dev (Workers AI calls go to your Cloudflare account)
bun run deploy   # wrangler deploy
```

Endpoints: `POST /chat` (`{ message }`, graph page chat), `POST /improve-prompt`, `POST /generate-template`, `POST /shorten` and `GET /s/:code` (URL shortener). The site calls it at `https://graph-chat.thomasyee28.workers.dev`, hard-coded in the components under `src/components/graph` and `src/components/tools`.
