/**
 * Doc entry renderer for tools (MCP, hover, webviews).
 *
 * Entry bodies link to other entries with `[text](doc:entry-id)`. Each medium
 * decides what those links become: pass `linkTo` to produce URLs, or leave it
 * out to render plain text that names the entry id, which is what an agent
 * can pass back to look the entry up. The docs site resolves the same links
 * itself, in docs/plugins/remark-doc-links.mjs.
 */

import type { DocEntry } from "./types.js";
import { getDoc } from "./registry.js";

export interface RenderOptions {
  /** Resolve an entry id to a URL. Return undefined to render the link as plain text. */
  linkTo?: (id: string) => string | undefined;
}

const DOC_LINK = /\[([^\]]+)\]\(doc:([a-z0-9-]+)\)/g;

/** Render an entry as plain markdown: the body followed by a list of related entries. */
export function renderDocBody(entry: DocEntry, options: RenderOptions = {}): string {
  const parts: string[] = [resolveDocLinks(entry.body.trimEnd(), options)];

  const related = (entry.related ?? [])
    .map((id) => ({ id, title: getDoc(id)?.title }))
    .filter((r): r is { id: string; title: string } => r.title !== undefined);

  if (related.length > 0) {
    const items = related.map(({ id, title }) => {
      const url = options.linkTo?.(id);
      return url ? `- [${title}](${url})` : `- ${title} (\`${id}\`)`;
    });
    parts.push(["## See also", "", ...items].join("\n"));
  }

  return parts.join("\n\n") + "\n";
}

/** Rewrite `[text](doc:id)` links in markdown using the medium's link resolver. */
export function resolveDocLinks(markdown: string, options: RenderOptions = {}): string {
  return markdown.replace(DOC_LINK, (_match, text: string, id: string) => {
    const url = options.linkTo?.(id);
    return url ? `[${text}](${url})` : `${text} (\`${id}\`)`;
  });
}
