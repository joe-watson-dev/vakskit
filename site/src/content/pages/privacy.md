---
title: VaksKit Privacy Policy
description: How the VaksKit Chrome extension and local MCP server handle data. Nothing is collected, and everything runs locally on your device.
updated: November 28, 2026
---

**Effective date:** November 4, 2026 (Updated November 28, 2026 to include the local VaksKit MCP server)

This Privacy Policy explains how the VaksKit Chrome extension and the local VaksKit MCP server ("VaksKit") handle information. VaksKit is published by VAKAKS ([joedev.vakaks.com](https://joedev.vakaks.com/)), referred to as "we" or "us".

## Summary

- VaksKit reads the **content of the web pages you analyze**, only to show you results in its side panel or return them locally to your MCP client.
- That content is processed **locally on your device** and is never stored, sold, shared, or sent to us or anyone else.
- There is no VaksKit server, no account, no analytics, no advertising, and no tracking.
- For the Chrome extension, the only things saved are your **preferences**, on your own device.

## 1. Information VaksKit accesses

### Chrome Extension

VaksKit reads the web page in your active tab, but only after you grant it access to websites, and only:

- when you click **Analyze**;
- when you open the VaksKit side panel, for the page in your active tab;
- while the side panel is open and **Auto-analyze** is turned on, each time you switch tabs or a page finishes loading in the active tab. You can turn Auto-analyze off in the panel's menu.

VaksKit never reads pages while its side panel is closed.

From that page, VaksKit reads the title, meta tags, structured data, headings, links, images, main text content, and the fonts the page uses.

- **How it's used:** only to show you the results in the side panel: the SEO report and exports, the page as Markdown, and the fonts and type scale.
- **Where it goes:** nowhere. The information is processed in your browser, kept in memory only while you use the panel, and discarded when you analyze another page or close the panel. It's never sent to us or to anyone else.

The **Markdown → HTML** tool processes the text you type or paste the same way: locally, without saving or sending it.

### Local MCP Server (`vakskit-mcp`)

The VaksKit MCP server runs locally on your machine over `stdio`. When an AI client you configure calls a tool, the server fetches the requested public `http://` or `https://` URL directly from your machine, extracts clean Markdown or SEO data in memory (with a 60-second in-memory cache), and returns it directly to your local MCP client. Nothing is sent to VAKAKS or any third-party proxy.

## 2. Types of user data handled

**Website content** (text, links, images, headings, metadata, and fonts of the page you analyze) is the only type of user data VaksKit handles. It is used only as described in section 1, processed on your device, and never transmitted to us or to third parties.

VaksKit doesn't handle personally identifiable information, health, financial or authentication information, personal communications, location, web history, or user activity. It doesn't use cookies, analytics, crash reporting, or advertising.

## 3. Network requests made by the extension

VaksKit doesn't send data to any server operated by us. To work, it makes these requests directly from your browser, the same way a web page would:

- **Public files of the site you analyze:** `/llms.txt`, `/llms-full.txt`, `/robots.txt`, and `/sitemap.xml`, on that same website, to show whether they exist. These requests are sent without your cookies.
- **The site's icon (favicon):** loaded from the analyzed website to display it in the panel.
- **Images in previews:** the Markdown preview shows the images of the analyzed page, or of the Markdown you paste. These images load from their original addresses.
- **Fonts:** to preview the fonts a page uses, VaksKit may load the font files from the analyzed website or from Google Fonts (`fonts.googleapis.com`, `fonts.gstatic.com`).

As with any web request, the server that receives it can see your IP address and the address requested. Those servers are run by the websites you visit or by Google, under their own privacy policies (for Google Fonts: [policies.google.com/privacy](https://policies.google.com/privacy)). VaksKit sends them no other information.

## 4. Information stored on your device

VaksKit stores only your preferences, locally:

| What | Where | Purpose |
| --- | --- | --- |
| "Main content only" and "Auto-analyze" settings | Chrome extension storage (`chrome.storage.local`) | Remember your choices |
| Theme (light, dark, or system) | The extension's local storage | Remember your theme |

These preferences never leave your device. They're kept until you change them or remove the extension, which deletes them.

## 5. Permissions

| Permission | Why VaksKit needs it |
| --- | --- |
| Side panel | Shows VaksKit's interface next to the page |
| Scripting | Reads the current page when an analysis runs |
| Storage | Saves your preferences on your device |
| Access to websites (optional) | Lets VaksKit read the pages you choose to analyze. Requested only the first time you click Analyze; you can revoke it at any time in Chrome's extension settings |

## 6. Sharing and sale of data

We don't sell, rent, transfer, or share any user data with third parties. We don't use or transfer data for purposes unrelated to VaksKit's single purpose, and we don't use it to determine creditworthiness or for lending.

VaksKit's use of information complies with the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq), including the Limited Use requirements.

## 7. Security

VaksKit's code is bundled inside the extension; it doesn't download or run remote code. The scripts that read a page run in Chrome's isolated extension environment, separate from the page's own scripts. Previews are shown in a sandboxed frame where page scripts can't run.

## 8. Children

VaksKit isn't directed at children under 13 and doesn't knowingly collect information from anyone, including children.

## 9. Your choices

Because we don't collect or keep your data, there is nothing for us to access, correct, or delete. You stay in control in your browser:

- Turn off **Auto-analyze** in the VaksKit menu.
- Revoke website access in `chrome://extensions`.
- Remove the extension at any time, which deletes your saved preferences.

## 10. Changes to this policy

If this policy changes, we'll publish the new version on this page and update the effective date. If a future version of VaksKit ever needs to collect or transmit data (for example, for optional AI features), this policy will be updated **before** that version is released, and the feature will clearly tell you what it sends.

## 11. Contact

For questions about this policy or VaksKit, contact VAKAKS through [joedev.vakaks.com](https://joedev.vakaks.com/).
