# Eddie Vo — Personal Site (`eddievo.com`)

The official personal website of **Eddie Vo**, founder of [Eddie Vo, Company](https://eddievo.co) — a digital agency designing and building software, web experiences, and mobile apps.

## Stack

- **Framework**: Next.js 16 (App Router, static export via `output: 'export'`)
- **UI & Styling**: React 19, TypeScript 5.7, Tailwind CSS v4 (`Cormorant Garamond` + `Inter`)
- **Interactive 3D**: Three.js (`components/hero-stage.tsx` for the hero, `components/eddie-vo-three-scene.tsx` behind the rest) — volumetric noir light, click shockwave, orbital rings, and champagne embers
- **Content**: JSON + Markdown articles rendered via `react-markdown` (`components/article-markdown.tsx`)
- **Package Manager**: `pnpm`
- **Hosting**: Cloudflare Pages (auto-deploys on push to `main`, static security headers in `public/_headers`)

## Routes & Structure

- `/` (`app/page.tsx`, `components/eddie-vo-hero.tsx`) — Alternating Obsidian Black (`#080809`) and Warm Editorial White (`#f6f4ef`) sections:
  - **Hero** — Gaussian-splat portrait with drifting smoke and rising red sparks (`components/hero-stage.tsx`, assets in `public/hero/`, rebuild steps in `scripts/hero/README.md`). The still `public/eddie-vo.jpg` shows first, and stays for reduced motion or no WebGL. Flanked by split portals to `Eddie Vo, Company` and `About Eddie`
  - **01 · Agency & founder** — Agency (`eddievo.co`) vs. Founder (`/about`)
  - **02 · Journal** — Automatically pulls live posts from `lib/posts.ts` (full-width showcase for 1 post, featured + recent stack for 2+ posts)
  - **YouTube** — One line until there is a real video to show
  - **03 · Standards** — Operating standards & principles
  - **04 · Contact** — Email link and copy button for `hello@eddievo.com`
- `/blog` (`app/blog/page.tsx`, `components/journal-archive.tsx`) — Dedicated Journal archive with topic filters, live entry count, and featured lead card
- `/blog/[slug]` (`app/blog/[slug]/page.tsx`) — Statically generated article pages with OpenGraph/Twitter metadata and `BlogPosting` JSON-LD
- `/about` (`app/about/page.tsx`) — Founder biography & background. Build with `NEXT_PUBLIC_SHOW_GAPS=1` to see where facts from Eddie are still missing
- Menu, header and footer shared by every page: `components/site-chrome.tsx`
- `/sitemap.xml` & `/robots.txt` (`app/sitemap.ts`, `app/robots.ts`) — Dynamically includes all published blog posts

## Publishing Articles (VoSuite)

Articles published by **VoSuite** live in `content/blog/` as `<slug>.json` paired with WebP cover and inline images in `public/blog/`.

- `lib/posts.ts` (`getAllPosts()`, `getPost(slug)`) reads all `content/blog/*.json` files, validates them with `lib/blog-post.mjs`, calculates reading time, sorts newest-first, and feeds `/`, `/blog`, `/blog/[slug]`, and `sitemap.xml`.
- Optional handwritten entries can also be added to `JOURNAL_POSTS` in `lib/journal.ts`.
- To import a VoSuite article locally:

```bash
node scripts/import-vosuite-post.mjs <article.json> [cover-file]
```

## Development

```bash
pnpm install
pnpm dev
```

Type-check and build static export (`out/`):

```bash
pnpm typecheck
pnpm build
```

## Deployment

Every push to `main` triggers an automatic Cloudflare Pages build (`pnpm build` → static `out/` directory) and deploys to https://eddievo.com.
