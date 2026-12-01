/**
 * Generate Starlight reference pages from mt-runtimes descriptors.
 *
 * Reads the runtime catalog, resolves API descriptors for every device SKU
 * with published versions, and writes Starlight-compatible markdown files
 * to docs/src/content/docs/reference/.
 *
 * Usage: tsx scripts/generate-reference.ts
 */

import { mkdirSync, writeFileSync, rmSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import productNames from "./product-names.json" with { type: "json" };

// Import from the SDK source (parent directory)
import { renderDevicePage, renderBuiltinsPage } from "../../src/docs/runtime.js";

// Import from mt-runtimes (resolved via the SDK's node_modules)
import {
  allSkus,
  allProducts,
  getProductCatalog,
  getSkuEntry,
  getApiDescriptor,
  getMtActionsDescriptor,
} from "@maustec/mt-runtimes";

const __dirname = dirname(fileURLToPath(import.meta.url));
const docsContentRoot = resolve(__dirname, "..", "src", "content", "docs", "reference");

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function writePage(relativePath: string, content: string): void {
  const fullPath = resolve(docsContentRoot, relativePath);
  mkdirSync(dirname(fullPath), { recursive: true });
  writeFileSync(fullPath, content, "utf-8");
  console.log(`  wrote ${relativePath}`);
}

function cleanGeneratedDir(dir: string): void {
  const fullPath = resolve(docsContentRoot, dir);
  if (existsSync(fullPath)) {
    // Only remove .md files that have the generated marker, preserve .gitkeep
    // For simplicity in v0, just remove and re-create the directory's generated files
    rmSync(fullPath, { recursive: true });
  }
  mkdirSync(fullPath, { recursive: true });
}

/** Semver-ish comparison; a prerelease sorts below its release. */
function compareVersions(a: string, b: string): number {
  const [aCore = "", aPre] = a.split("-", 2);
  const [bCore = "", bPre] = b.split("-", 2);
  const aParts = aCore.split(".").map(Number);
  const bParts = bCore.split(".").map(Number);
  for (let i = 0; i < Math.max(aParts.length, bParts.length); i++) {
    const diff = (aParts[i] ?? 0) - (bParts[i] ?? 0);
    if (diff !== 0) return diff;
  }
  if (aPre === bPre) return 0;
  if (aPre === undefined) return 1;
  if (bPre === undefined) return -1;
  return aPre.localeCompare(bPre, undefined, { numeric: true });
}

// ---------------------------------------------------------------------------
// Device reference pages
// ---------------------------------------------------------------------------

function generateDevicePages(): void {
  console.log("Generating device reference pages...");
  cleanGeneratedDir("devices");

  // Write the index page
  const skus = allSkus();
  const indexLines: string[] = [
    "---",
    'title: "Supported Devices"',
    'description: "Per-device API reference for MTP plugin development"',
    "---",
    "",
    "API reference pages are generated from [mt-runtimes](https://github.com/maustec/mt-runtimes) descriptors.",
    "",
    "## Devices",
    "",
  ];

  for (const product of allProducts()) {
    const catalog = getProductCatalog(product);

    // This is where we got "Edge O Matic" instead, which is wrong. We'll leave it as a slug.
    // const productTitle = product.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    const productTitle = productNames[product as keyof typeof productNames] ?? product;

    indexLines.push(`### ${productTitle}`);
    indexLines.push("");
    indexLines.push('<div class="version-grid">');

    const skuNames = Object.keys(catalog.skus);
    const skuCount = skuNames.length;

    for (const [skuOrder, sku] of skuNames.entries()) {
      const entry = getSkuEntry(sku);

      if (entry.versions.length === 0) {
        indexLines.push(`<div class="version-card is-empty"><strong>${sku}</strong><span>No published firmware versions yet</span></div>`);
        continue;
      }

      const versions = [...entry.versions].sort((a, b) => compareVersions(b.version, a.version));

      versions.forEach((ver, order) => {
        const slug = `${sku.toLowerCase()}-${ver.version.replace(/\./g, "-")}`;
        indexLines.push(
          `<a class="version-card" href="./${product}/${slug}/"><strong>${sku}</strong><span class="version">v${ver.version}</span><span class="badge badge-status-${ver.status}">${ver.status}</span></a>`,
        );

        // Generate the per-version page, grouped under its product in the sidebar
        const api = getApiDescriptor(sku, ver.version);
        const label = skuCount > 1 ? `${sku} v${ver.version}` : `v${ver.version}`;
        writePage(
          `devices/${product}/${slug}.md`,
          renderDevicePage(api, productTitle, { label, order: skuOrder * 1000 + order }),
        );
      });
    }

    indexLines.push("</div>");
    indexLines.push("");
  }

  writePage("devices/index.md", indexLines.join("\n"));
}

// ---------------------------------------------------------------------------
// Builtins reference pages
// ---------------------------------------------------------------------------

function generateBuiltinsPages(): void {
  console.log("Generating builtins reference pages...");
  cleanGeneratedDir("builtins");

  try {
    const builtins = getMtActionsDescriptor();
    writePage("builtins/index.md", renderBuiltinsPage(builtins));
  } catch (e) {
    console.warn(`  Warning: Could not load Plugin Runtime descriptor: ${e}`);

    // Write a placeholder
    writePage(
      "builtins/index.md",
      [
        "---",
        'title: "Plugin Runtime Builtins"',
        'description: "Core builtin operations"',
        "---",
        "",
        ":::caution",
        "Could not load Plugin Runtime runtime descriptor. Ensure @maustec/mt-runtimes is installed.",
        ":::",
      ].join("\n"),
    );
  }
}

// ---------------------------------------------------------------------------
// Language reference stub (placeholder for registry-driven content)
// ---------------------------------------------------------------------------

function generateLanguagePages(): void {
  console.log("Generating language reference stubs...");
  cleanGeneratedDir("language");

  // These will eventually be populated from the doc registry.
  // For now, write a single index that explains the structure.
  writePage(
    "language/index.md",
    [
      "---",
      'title: "MTP Language Reference"',
      'description: "Syntax and semantics of the MTP plugin language"',
      "---",
      "",
      "The MTP (Maus-Tec Plugin) language compiles to JSON for the Plugin Runtime.",
      "",
      ":::note",
      "Language reference topics will be generated from the SDK doc registry.",
      ":::",
    ].join("\n"),
  );
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main(): void {
  console.log(`Output: ${docsContentRoot}\n`);

  generateLanguagePages();
  generateBuiltinsPages();
  generateDevicePages();

  console.log("\nDone.");
}

main();
