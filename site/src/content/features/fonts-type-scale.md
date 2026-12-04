---
title: Fonts & Type Scale
tagline: See every font a page actually renders, where it is used, and copy-ready CSS to reuse it.
summary: Inspect rendered typography across H1-H6, body copy, and buttons. Identify Google Fonts, Adobe Fonts, Next.js, self-hosted, or system stacks and copy clean CSS.
order: 5
product: extension
badge: .css
accent: pink
since: v0.1.0
highlights:
  - Detects the actual rendered font family per typographic role (H1, paragraph, buttons…)
  - Identifies font source (Google Fonts, Adobe, Next.js, self-hosted, system)
  - Generates safe, copy-ready @import and CSS custom property snippets
  - "Security-first previews: rebuilds Google Fonts URLs from the family name rather than trusting page stylesheets"
---

## Real rendered typography, not just declared CSS

CSS `font-family` stacks often list five fallbacks, and DevTools makes you click element by element to figure out what is actually rendering.

VaksKit inspects the active page's computed styles and loaded font faces to give you a clean **type scale map**:

- **Every active font family** paired with the roles where it appears (`H1`, `H2`, body text, UI buttons, code)
- **Origin detection** so you know immediately whether a font comes from Google Fonts, Adobe Fonts, Next.js `next/font`, self-hosted files, or the OS system stack
- **Copy-ready snippets** so you can drop the font import and CSS variables straight into your own project

## Safe font previews

VaksKit treats every inspected page as untrusted. To preview Google Fonts inside the side panel, it builds clean Google Fonts URLs strictly from the sanitized family name instead of loading arbitrary stylesheet URLs from the inspected site.
