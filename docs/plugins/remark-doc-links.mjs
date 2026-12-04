/**
 * Remark plugin for the registry-backed docs pages.
 *
 * - Rewrites `[text](doc:entry-id)` links to the entry's page URL.
 * - Appends a "See also" list from the page's `related` frontmatter.
 *
 * The entries are the same Markdown files the SDK embeds for the MCP server
 * (see scripts/docs-loader.mjs). Unknown ids fail the build.
 */

import { resolve } from "node:path";
import { loadDocs, pagePath } from "../../scripts/docs-loader.mjs";

const contentRoot = resolve(import.meta.dirname, "../src/content/docs");

/** @param {{ base?: string }} options `base` is the site's base path, e.g. "/mt-sdk". */
export default function remarkDocLinks({ base = "" } = {}) {
  return (tree, file) => {
    const pages = new Map(
      loadDocs(contentRoot).map(({ entry, file: path }) => [entry.id, { title: entry.title, url: `${base}/${pagePath(path)}` }]),
    );

    const resolveId = (id) => {
      const page = pages.get(id);
      if (!page) throw new Error(`${file.path}: unknown doc entry "${id}"`);
      return page;
    };

    walk(tree, (node) => {
      if (node.type === "link" && node.url.startsWith("doc:")) node.url = resolveId(node.url.slice(4)).url;
    });

    const related = file.data.astro?.frontmatter?.related;
    if (Array.isArray(related) && related.length > 0) {
      tree.children.push(
        { type: "heading", depth: 2, children: [{ type: "text", value: "See also" }] },
        {
          type: "list",
          ordered: false,
          spread: false,
          children: related.map((id) => {
            const { title, url } = resolveId(id);
            return {
              type: "listItem",
              spread: false,
              children: [{ type: "paragraph", children: [{ type: "link", url, children: [{ type: "text", value: title }] }] }],
            };
          }),
        },
      );
    }
  };
}

function walk(node, visit) {
  visit(node);
  for (const child of node.children ?? []) walk(child, visit);
}
