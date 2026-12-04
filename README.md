<div align="center">

<img src="public/icons/icon128.png" alt="VaksKit logo" width="96" height="96" />

# VaksKit

**Understand any web page: SEO, content and fonts, from Chrome's side panel.**

[![Chrome MV3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)
[![Version](https://img.shields.io/badge/version-0.1.1-6a4cf5)](public/manifest.json)
[![MCP Server](https://img.shields.io/badge/MCP-Free%20Local%20Server-10b981)](docs/MCP.md)
[![License](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vitejs.dev)
[![pnpm](https://img.shields.io/badge/pnpm-required-F69220?logo=pnpm&logoColor=white)](https://pnpm.io)

[Features](#features) · [Free MCP Server & AI Plugin](#mcp-server) · [Getting started](#getting-started) · [How it works](#how-it-works) · [Project structure](#project-structure) · [Contributing](#contributing)

</div>

---

VaksKit lives in Chrome's side panel, reads the page you're on, and gives you results you can copy straight into a project: SEO as JSON or TypeScript, the page as clean Markdown, the fonts and how to use them.

> Made by [VAKAKS](https://joedev.vakaks.com/)

<a id="features"></a>

## ✨ Features

| Feature | What you get |
| --- | --- |
| 📊 **SEO report** | A 0–100 score, a Google-style result preview, checks (title and description length, H1, canonical, Open Graph, image alt text…), a headings outline, link and image stats |
| 📦 **Export SEO** | The page's SEO as **JSON**, **TypeScript**, ready-to-paste **HTML `<head>` tags**, or a **Markdown report**. Framework-agnostic: works in any project |
| 🤖 **AI & crawler files** | Detects `/llms.txt`, `/llms-full.txt`, `/robots.txt` and `/sitemap.xml`, with view, copy and download |
| 📝 **Page → Markdown** | The page's main content as clean GitHub-flavored Markdown with YAML front matter. Raw or preview, copy or download `.md` |
| 🔤 **Fonts & type scale** | Which fonts the page really renders with, where each is used (H1, paragraph, buttons…), where they come from (Google Fonts, Adobe, Next.js, self-hosted, system) and copy-ready CSS to use them |
| 🌐 **Markdown → HTML** | Paste Markdown, preview it, copy the HTML or download a standalone `.html` file |

Also: light, dark and system themes; auto-analyze when you change tabs; and a scan overlay on the page while it's being read.

<a id="mcp-server"></a>

## 🔌 Free MCP Server & AI Agent Plugin

VaksKit also ships a **100% free, local MCP server** (`mcp/`) and an **Antigravity plugin bundle** (`plugin/`) powered by the same core engine — so **Claude Code, Claude Desktop, Gemini CLI, Antigravity, and Cursor** can read websites and audit SEO with **80–95% fewer tokens** (no API keys, no headless browser required).

- **`vakskit_page_outline`** (~150–300 tokens): inspect headings, per-section token costs, and SEO score before reading a full page.
- **`vakskit_fetch_markdown`**: clean Defuddle Markdown with section-level filtering, `stripImages` / `stripLinks`, and live token-savings telemetry.
- **`vakskit_seo_audit`**: compact 0–100 audit (meta, canonical mismatch, heading skips, missing alt text, JSON-LD validity) or code exports (`json`, `typescript`, `html_tags`, `markdown`).
- **`vakskit_site_files`**: checks `/llms.txt`, `/llms-full.txt`, `/robots.txt`, and `/sitemap.xml`.
- **`vakskit_extract_structured`**: extracts *only* the requested slices (`meta`, `openGraph`, `twitter`, `jsonLd`, `headings`, `links`, `images`, `hreflang`, `icons`).

**Quick install from this repo:**

```bash
pnpm mcp:install && pnpm mcp:build
pnpm plugin:install   # installs the Antigravity plugin (MCP + skills + rules)
```

For full setup instructions for **Claude Code, Claude Desktop, Gemini CLI, Cursor, and Antigravity** (including `npx -y vakskit-mcp`), see **[docs/MCP.md](docs/MCP.md)**.

<a id="getting-started"></a>

## 🚀 Getting started

**Requirements:** Node 22.12+ (or 20.19+), [pnpm](https://pnpm.io/) (this repo uses pnpm, not npm), and Chrome 116+.

```bash
git clone https://github.com/joe-watson-dev/vakskit.git
cd vakskit
pnpm install
pnpm build
```

Load the extension:

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose the `dist/` folder.
3. Pin VaksKit and click its icon to open the side panel, then **Analyze**. Chrome asks once for permission to read pages.

### 🔁 Development loop

```bash
pnpm dev
```

This rebuilds `dist/` on every change. Then click the reload icon on the VaksKit card in `chrome://extensions` and reopen the side panel. There's no hot reload: Chrome extensions need that reload.

To debug, right-click inside the side panel → **Inspect** (panel UI). For the service worker, use the **service worker** link on the extension card.

## 📜 Scripts

| Script | What it does |
| --- | --- |
| `pnpm build` | Type-check and build the extension into `dist/` |
| `pnpm typecheck` | Type-check only (TypeScript 7 `tsc`) |
| `pnpm dev` | Rebuild `dist/` on every file change |
| `pnpm lint` | ESLint (no warnings allowed) |
| `pnpm mcp:install` | Install dependencies for the local VaksKit MCP server (`mcp/`) |
| `pnpm mcp:build` | Type-check and bundle the MCP server into `mcp/dist/index.js` |
| `pnpm plugin:install` | Install the VaksKit Antigravity plugin into `~/.gemini/config/plugins/vakskit` |
| `pnpm zip` | Build and pack `vakskit.zip` for the Chrome Web Store |
| `pnpm icons` | Regenerate `public/icons/*.png` from `scripts/make-icons.mjs` |

<a id="how-it-works"></a>

## ⚙️ How it works

```
toolbar icon ─► background.ts opens the side panel
                       │
side panel (React) ────┤  chrome.scripting.executeScript
                       ▼
              the inspected page
              ├─ vendor/defuddle.js   finds the main content
              ├─ extractPage()        meta tags, JSON-LD, headings, links, images, cleaned HTML
              ├─ extractFonts()       fonts in use, per role, and where they come from
              └─ showScanOverlay()    the visual scan while reading
                       │  returns plain data
                       ▼
side panel ─ markdown.ts   HTML → Markdown (turndown + GFM), Markdown → HTML (marked + DOMPurify)
             exporters.ts  SEO → JSON / TypeScript / HTML tags / Markdown report
             score.ts      checks → score
             fonts.ts      fonts → import snippets and CSS
```

> [!IMPORTANT]
> Things to know before changing the code:

- **Injected functions must be self-contained.** `extractPage`, `extractFonts` and `showScanOverlay` run inside the page. Chrome serializes them with `toString()`, so they can't import anything or use variables from outside the function.
- **Site access is optional.** `<all_urls>` is an optional host permission, requested on the first Analyze click (it needs a user gesture), not at install.
- **Page content is untrusted.** Previews render in a sandboxed iframe (no scripts, links open in a new tab). Markdown is HTML-escaped before it's highlighted. For fonts, only Google Fonts URLs rebuilt from the family name are loaded, never a stylesheet URL taken from the page.
- **Defuddle** is copied as-is from `node_modules/defuddle/dist/index.full.js` to `dist/vendor/defuddle.js` by a small Vite plugin (`vite.config.ts`).
- **Settings** (`mainOnly`, `auto`) are kept in `chrome.storage.local`. The theme is kept in `localStorage` under `vakskit-theme`, and `public/theme-init.js` applies it before first paint to avoid a flash.

<a id="project-structure"></a>

## 🗂️ Project structure

```
public/
  manifest.json        MV3 manifest (side panel, scripting, storage)
  theme-init.js        applies the theme before React loads
  icons/               toolbar and store icons
sidepanel.html         side panel entry
src/
  background.ts        service worker: opens the panel on icon click
  index.css            design tokens (light and dark) and every component style
  sidepanel/
    App.tsx            screens, analyze flow, header, menu, toast, credit
    Home.tsx           site line, score and Markdown tiles, feature rows
    SeoScreen.tsx      SEO report
    ExportScreen.tsx   JSON / TypeScript / HTML tags / Report
    MarkdownScreen.tsx page as Markdown (raw / preview)
    FontsScreen.tsx    fonts and type scale
    ConvertScreen.tsx  Markdown → HTML
    Menu.tsx           ··· menu (theme, settings, clear)
  components/          icons, site favicon
  lib/
    chrome.ts          tab lookup, permissions, analyzeTab()
    extract.ts         runs in the page: SEO + cleaned HTML
    fonts-extract.ts   runs in the page: fonts per role
    overlay.ts         runs in the page: scan animation
    markdown.ts        browser Markdown preview + re-exports from markdown-core
    markdown-core.ts   shared Node+Browser Markdown builder, section reader, token telemetry
    site-files.ts      shared /llms.txt, /robots.txt, /sitemap.xml fetcher
    mdsource.ts        raw Markdown highlighting (escaped)
    exporters.ts       JSON / TS / HTML / report output + upgraded SEO audit
    fonts.ts           font snippets and CSS
    score.ts           SEO score
    theme.ts           theme hook
    url.ts             tracking-parameter cleanup, host names
    files.ts           copy and download helpers
    types.ts           shared types
mcp/                   free standalone local MCP server (vakskit-mcp)
plugin/                Antigravity plugin bundle (plugin.json, skills, rules, mcp_config.json)
docs/
  MCP.md               full MCP server & multi-agent setup guide
  ROADMAP.md           what's next
  ui-prototype.html    the approved UI mockup
```

## 🎨 Design

The UI follows `docs/ui-prototype.html`. Please keep to it:

- **Violet primary** (`#6a4cf5`) on a soft violet-to-white gradient. Dark mode is near-black and neutral (no navy).
- **White floating cards** with light, soft shadows and no outlines. Avoid boxed, bordered layouts.
- **Compact controls** sized for a side panel. Plus Jakarta Sans for the UI, JetBrains Mono for code (both bundled locally via `@fontsource`).
- **File-type tags** have their own accents: `.json` amber, `.ts` blue, `.md` teal, `.html` orange, `.css` pink. Keep them readable (WCAG AA) in both themes.

All tokens and component styles live in `src/index.css` (plain CSS classes; Tailwind 4 is set up through `@tailwindcss/vite`).

## 🧰 Stack

React 19 · TypeScript 7 · Vite 8 (Rolldown) · Chrome Manifest V3 · Defuddle · turndown (+ GFM) · marked · DOMPurify · Tailwind CSS 4

## 🌐 Website

`site/` is an **Astro** static product hub (landing page, Markdown-powered feature guides, version story & changelog, and privacy policy) deployed on Vercel, separate from the extension:

- Vercel project **Root Directory**: `site` (`framework: "astro"`, `buildCommand: "pnpm build"`, `outputDirectory: "dist"`).
- `site/vercel.json` only deploys when something inside `site/` changes, so extension commits don't trigger a deploy.
- Content lives in Markdown collections under `site/src/content/` (`features/`, `releases/`, and `pages/privacy.md`).
- Run locally with `pnpm site:install && pnpm site:dev`, or build with `pnpm site:build`.

<a id="contributing"></a>

### TypeScript 7 and ESLint

`tsc` is TypeScript 7 (the native compiler, installed as `@typescript/native`). typescript-eslint doesn't support TypeScript 7 yet, so the `typescript` package name points to the TypeScript 6 compatibility build (`@typescript/typescript6`), as the TypeScript team recommends. When typescript-eslint supports 7.x, drop the alias and keep a single `typescript`.

## 🤝 Contributing

1. Branch from `main`.
2. Run `pnpm lint` and `pnpm build` before you push, and test the change by loading `dist/` in Chrome.
3. Open a pull request with a short description and a screenshot for UI changes.

See [docs/ROADMAP.md](docs/ROADMAP.md) for planned features.

---

<div align="center">

Made with care by <a href="https://joedev.vakaks.com/"><b>VAKAKS</b></a>

</div>
