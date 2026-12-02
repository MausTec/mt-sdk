/**
 * Maus-Tec SDK Documentation Registry
 *
 * The documentation registry is a single source of truth for plugin/app development
 * documentation, which is then recycled by other tools to produce structured
 * documentation as needed throughout the development workflow.
 *
 * Entries are registered here, and consumers (MCP, LSP, webview) query the
 * registry by ID or category.
 *
 * Content is NOT populated in this file. The built-in entries are Markdown files
 * in docs/src/content/docs (see scripts/docs-loader.mjs), embedded at build time
 * and registered by src/docs/content.ts. The docs site renders the same files.
 */

import type { DocEntry, DocCategory } from "./types.js";

const entries: Map<string, DocEntry> = new Map();

/**
 * Register a documentation entry. Throws on duplicate IDs.
 */
export function registerDoc(entry: DocEntry): void {
  if (entries.has(entry.id)) {
    throw new Error(`Duplicate doc entry ID: "${entry.id}"`);
  }
  entries.set(entry.id, entry);
}

/**
 * Register multiple documentation entries at once.
 */
export function registerDocs(docs: DocEntry[]): void {
  for (const entry of docs) {
    registerDoc(entry);
  }
}

/**
 * Retrieve a single doc entry by ID, or undefined if not found.
 */
export function getDoc(id: string): DocEntry | undefined {
  return entries.get(id);
}

/**
 * Retrieve all doc entries matching a category.
 */
export function getDocsByCategory(category: DocCategory): DocEntry[] {
  return [...entries.values()].filter((e) => e.category === category).sort(compareEntries);
}

/**
 * Retrieve all registered doc entries.
 */
export function getAllDocs(): DocEntry[] {
  return [...entries.values()].sort(compareEntries);
}

/**
 * List all registered doc IDs.
 */
export function listDocIds(): string[] {
  return [...entries.keys()];
}

/** Order by `order` (entries without one last), then by title. */
function compareEntries(a: DocEntry, b: DocEntry): number {
  const byOrder = (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER);
  return byOrder !== 0 ? byOrder : a.title.localeCompare(b.title);
}
