/**
 * Doc registry entry types.
 *
 * These types define the structured documentation format consumed by:
 * - MCP server
 * - LSP hover/completion (returns the summary)
 * - VSCode webview (renders searchable reference)
 *
 * Entries are authored as Markdown files in docs/src/content/docs, which the docs
 * site renders directly and scripts/docs-loader.mjs reads into this shape.
 */

/** Top-level category for organizing documentation entries. */
export type DocCategory = "language" | "runtime" | "builtin" | "guide";

/** A single documentation entry in the registry. */
export interface DocEntry {
  /** Unique identifier (kebab-case, e.g. "pipes", "control-flow"). */
  id: string;

  /** Human-readable title. */
  title: string;

  /** Organizational category. */
  category: DocCategory;

  /** One-line summary used in hover tooltips and completion details. */
  summary: string;

  /**
   * Full markdown body used in MCP responses, webview, and docs site.
   * Link to other entries with `[text](doc:entry-id)`; renderers resolve these for their medium.
   */
  body: string;

  /** IDs of related entries for cross-linking. */
  related?: string[];

  /** Sort position within the category (lower first). Entries without one sort last, by title. */
  order?: number;
}
