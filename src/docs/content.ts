/**
 * Built-in SDK documentation.
 * 
 * The idea is to embed docs into the SDK so that they are also accessible in code
 * to the tools that need it. This way, docs are not only on a human-readable site
 * (the Starlight site) but also within the SDK and IDE as well.
 *
 * The entries are authored as Markdown in docs/src/content/docs and embedded
 * into content.generated.ts by scripts/embed-docs.mjs (run by the build, test
 * and lint scripts, or `npm run docs:embed`). `registerSdkDocs()` adds them to
 * the registry and is safe to call more than once. Consumers (the MCP server,
 * the LSP) call it before querying the registry.
 */

import type { DocEntry } from "./types.js";
import { getDoc, registerDoc } from "./registry.js";
import { GENERATED_DOCS } from "./content.generated.js";

/** Every built-in entry. */
export const SDK_DOCS: readonly DocEntry[] = GENERATED_DOCS;

/** Register the built-in documentation. Entries that are already registered are skipped. */
export function registerSdkDocs(): void {
  for (const entry of SDK_DOCS) {
    if (!getDoc(entry.id)) registerDoc(entry);
  }
}
