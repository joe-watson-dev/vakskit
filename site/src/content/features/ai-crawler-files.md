---
title: AI & Crawler Files
tagline: Detect, inspect, and download /llms.txt, /llms-full.txt, /robots.txt, and /sitemap.xml.
summary: Check whether any site is AI-ready and crawlable, with smart filtering that ignores false-positive SPA HTML fallback pages.
order: 4
product: both
badge: llms.txt
accent: blue
since: v0.1.0
highlights:
  - Checks /llms.txt, /llms-full.txt, /robots.txt, and /sitemap.xml in parallel
  - Automatically filters out SPA catch-all HTML fallback pages
  - View, copy, or download any discovered file in one click
  - Available in MCP via vakskit_site_files for instant docs discovery
mcpTools:
  - vakskit_site_files
---

## AI-readiness at a glance

Modern documentation sites and developer tools increasingly ship `/llms.txt` and `/llms-full.txt` alongside traditional `/robots.txt` and `/sitemap.xml` files.

VaksKit checks all four files directly on the target origin without sending your cookies, and lets you **view, copy, or download** them right away.

## No false positives on SPAs

Many Single-Page Applications return `200 OK` with `index.html` for unknown paths like `/llms.txt`. VaksKit inspects content types and bodies to filter out SPA HTML fallbacks so you only see genuine crawler and AI index files.

## Faster docs research for agents

Before crawling ten documentation pages, an AI agent using `vakskit_site_files(url, files=["llms.txt"])` can grab the site's curated index in a single lightweight call.
