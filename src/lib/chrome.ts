import { extractPage } from './extract';
import { showScanOverlay } from './overlay';
import { extractFonts } from './fonts-extract';
import type { PageResult } from './types';

const ALL_SITES = { origins: ['<all_urls>'] };

/** The side panel follows the active tab. */
export async function getTargetTab(): Promise<chrome.tabs.Tab | undefined> {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  return tab;
}

export const hasSiteAccess = () => chrome.permissions.contains(ALL_SITES);

/**
 * Must be called straight from a click handler (needs a user gesture).
 * Resolves immediately, without a prompt, once access was granted before.
 */
export const requestSiteAccess = () => chrome.permissions.request(ALL_SITES);

export function isAnalyzable(url?: string) {
  return !!url && /^(https?|file):/.test(url) && !/^https:\/\/chrome(webstore)?\.google\.com\/webstore/.test(url);
}

export async function analyzeTab(tabId: number, mainOnly: boolean): Promise<PageResult> {
  // Load Defuddle into the page's isolated world (not the page's own scripts).
  await chrome.scripting.executeScript({ target: { tabId }, files: ['vendor/defuddle.js'] }).catch(() => undefined);
  const [res] = await chrome.scripting.executeScript({
    target: { tabId },
    func: extractPage,
    args: [{ mainOnly }],
  });
  if (!res?.result) throw new Error('The page did not return any data.');
  const page = res.result as PageResult;
  // Fonts are a bonus: never let them break the analysis.
  const [fonts] = await chrome.scripting.executeScript({ target: { tabId }, func: extractFonts }).catch(() => [undefined]);
  if (fonts?.result) page.fonts = fonts.result;
  return page;
}

export { fetchSiteFiles } from './site-files';
export type { SiteFile } from './site-files';

/** Visual only: sweep a scan line over the page while it is read. Never blocks or fails analysis. */
export function showScan(tabId: number) {
  chrome.scripting.executeScript({ target: { tabId }, func: showScanOverlay }).catch(() => undefined);
}
