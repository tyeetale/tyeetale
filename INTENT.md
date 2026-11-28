# INTENT

## Purpose
Thomas Yee's personal site (tyeetale.vercel.app): a text-forward portfolio that explains who he is, what he has built, and how the pieces connect. It doubles as a small playground (graph, tools, experiments) and has a machine-readable twin (`/llms.txt`).

## In scope
- Homepage: intro, other projects, timeline, past projects, footer (socials, human/machine toggle, QR, graph link).
- Project write-ups (`src/content/projects/*.mdx`) and notes (`src/content/notes/*.mdx`), RSS, sitemap, SEO metadata.
- `/graph`: force-directed map of projects and topics, built at build time from MDX frontmatter (`topics`, `connections`) plus non-MDX nodes in `src/data/graph.ts`. Click for a sidebar, search with focus, topic filters, hover highlights, AI chat.
- `/tools`: small utilities (pomodoro, todo, valuation calc, prompt tools, URL shortener).
- `workers/graph-chat`: Cloudflare Worker for chat, prompt tools, and the URL shortener.

## Out of scope
- Accounts, auth, CMS, server-side rendering (site is static).
- Conversation memory in the chat; model fine-tuning.
- Renaming the product or changing what the site is for (owner decision).

## Current state (2026-11-27)
- Astro 5 static build, 21 pages, `bun run build` passes.
- All three 2025-06-10 specs are largely shipped; see the status table in `NEXT.md`.
- Graph data has one source of truth: MDX frontmatter for MDX projects, `extraProjects` for Blue Origin / Onsite / Mosslayer / NYU Shanghai. Graph logic lives in pure functions with `bun test` coverage (`src/data/graph.test.ts`).
- On screens narrower than 768px `/graph` shows a list fallback instead of the canvas (owner's choice in `52675b7`).
- The worker is deployed separately; the site hard-codes its URL.
