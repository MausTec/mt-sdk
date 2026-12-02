/**
 * Documentation loader.
 *
 * The SDK documentation is authored as Markdown files with Starlight-style
 * frontmatter in docs/src/content/docs. The docs site renders those files
 * directly; this loader reads the same files into registry entries
 * (src/docs/types.ts) so the MCP server, LSP and other tools can serve them.
 *
 * Frontmatter keys:
 *
 *   title        required  Page title
 *   description  required  One-line summary (hover tooltips, MCP listings)
 *   docId        optional  Entry id when it should differ from the file name
 *   sidebar.order optional Sort position (also the Starlight sidebar order)
 *   related      optional  Ids of related entries
 *
 * The category comes from the directory the file is in (see DOC_SOURCES).
 * In the body, link to other entries with `[text](doc:entry-id)`.
 */

import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { parse as parseYaml } from "yaml";

/** Directories (relative to the content root) that hold registry entries. */
export const DOC_SOURCES = [
  { dir: "guides", category: "guide" },
  { dir: "reference/language", category: "language" },
];

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

/**
 * Parse one Markdown file into a registry entry.
 * `path` is only used in error messages.
 */
export function parseDocMarkdown(source, { path, category }) {
  const match = FRONTMATTER.exec(source);
  if (!match) throw new Error(`${path}: missing frontmatter`);

  let meta;
  try {
    meta = parseYaml(match[1]);
  } catch (e) {
    throw new Error(`${path}: invalid frontmatter: ${e.message}`);
  }

  if (meta === null || typeof meta !== "object") throw new Error(`${path}: frontmatter must be a mapping`);

  const requireString = (key) => {
    if (typeof meta[key] !== "string" || meta[key].trim() === "") {
      throw new Error(`${path}: frontmatter "${key}" is required`);
    }

    return meta[key];
  };

  const id = meta.docId ?? basename(path).replace(/\.md$/, "");

  if (typeof id !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) {
    throw new Error(`${path}: entry id "${id}" must be kebab-case`);
  }

  const entry = {
    id,
    title: requireString("title"),
    category,
    summary: requireString("description"),
    body: source.slice(match[0].length).trim() + "\n",
  };

  const order = meta.sidebar?.order;
  if (order !== undefined) {
    if (typeof order !== "number") throw new Error(`${path}: sidebar.order must be a number`);
    entry.order = order;
  }

  if (meta.related !== undefined) {
    if (!Array.isArray(meta.related) || meta.related.some((r) => typeof r !== "string")) {
      throw new Error(`${path}: "related" must be a list of entry ids`);
    }

    entry.related = meta.related;
  }

  return entry;
}

/**
 * Load every registry entry under a content root.
 * Returns `{ entry, file }` pairs where `file` is the path relative to the root
 * (e.g. "reference/language/pipes.md"), which the docs site uses to build page URLs.
 * Throws on duplicate ids and on `doc:` links or `related` ids that do not resolve.
 */
export function loadDocs(contentRoot) {
  const loaded = [];

  for (const { dir, category } of DOC_SOURCES) {
    const files = readdirSync(join(contentRoot, dir)).filter((f) => f.endsWith(".md")).sort();

    for (const name of files) {
      const file = `${dir}/${name}`;
      const source = readFileSync(join(contentRoot, file), "utf-8");
      loaded.push({ entry: parseDocMarkdown(source, { path: file, category }), file });
    }
  }

  const ids = new Map();
  for (const { entry, file } of loaded) {
    if (ids.has(entry.id)) 
      throw new Error(`${file}: duplicate entry id "${entry.id}" (also ${ids.get(entry.id)})`);
    
    ids.set(entry.id, file);
  }

  for (const { entry, file } of loaded) {
    const referenced = [...(entry.related ?? []), ...findDocLinks(entry.body)];
    
    for (const id of referenced) {
      if (!ids.has(id)) throw new Error(`${file}: unknown doc entry "${id}"`);
    }
  }

  return loaded;
}

/** Ids referenced by `[text](doc:id)` links in a markdown string. */
export function findDocLinks(markdown) {
  return [...markdown.matchAll(/\]\(doc:([a-z0-9-]+)\)/g)].map((m) => m[1]);
}

/** Site page path (relative to the docs root, ending in "/") for a loaded file. */
export function pagePath(file) {
  const withoutExt = file.replace(/\.md$/, "");
  return withoutExt.endsWith("/index") ? withoutExt.slice(0, -"index".length) : `${withoutExt}/`;
}
