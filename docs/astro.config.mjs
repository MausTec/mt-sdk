import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import remarkDocLinks from "./plugins/remark-doc-links.mjs";
import { existsSync, readdirSync, readFileSync } from "node:fs";

// TextMate grammars shared with the VS Code extension, so docs and editor highlight identically.
const loadGrammar = (file, name) => ({
  ...JSON.parse(readFileSync(new URL(`../vscode/syntaxes/${file}`, import.meta.url), "utf-8")),
  name,
});
const mtpLangs = [loadGrammar("mtp.tmLanguage.json", "mtp"), loadGrammar("mtp-test.tmLanguage.json", "mtp-test")];

// One collapsed sidebar group per product directory written by scripts/generate-reference.ts.
const productNames = JSON.parse(readFileSync("./scripts/product-names.json", "utf-8"));
const devicesDir = "./src/content/docs/reference/devices";
const deviceGroups = existsSync(devicesDir)
  ? readdirSync(devicesDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => ({
        label: productNames[entry.name] ?? entry.name,
        collapsed: true,
        items: [{ autogenerate: { directory: `reference/devices/${entry.name}` } }],
      }))
  : [];

const base = "/mt-sdk";

export default defineConfig({
  site: "https://maustec.github.io",
  base,
  markdown: {
    remarkPlugins: [[remarkDocLinks, { base }]],
  },
  integrations: [
    starlight({
      title: "Maus-Tec Plugin SDK",
      logo: {
        src: "./src/assets/logo.svg",
        replacesTitle: false,
      },
      social: [
        {
          icon: "github",
          label: "GitHub",
          href: "https://github.com/maustec/mt-sdk",
        },
      ],
      pagination: false,
      customCss: ["./src/styles/custom.css"],
      components: {
        SiteTitle: "./src/components/SiteTitle.astro",
        ThemeProvider: "./src/components/ThemeProvider.astro",
        ThemeSelect: "./src/components/ThemeSelect.astro",
      },
      expressiveCode: {
        themes: ["tokyo-night"],
        // The translucent code background is read as near-white, which makes the contrast fixer darken every token.
        minSyntaxHighlightingColorContrast: 0,
        shiki: { langs: mtpLangs },
        styleOverrides: {
          borderColor: "rgb(255 255 255 / 0.1)",
          borderRadius: "0.5rem",
          codeBackground: "rgb(255 255 255 / 0.04)",
          frames: {
            editorTabBarBackground: "rgb(255 255 255 / 0.04)",
            editorActiveTabBackground: "rgb(255 255 255 / 0.04)",
            terminalBackground: "rgb(255 255 255 / 0.04)",
            terminalTitlebarBackground: "rgb(255 255 255 / 0.04)",
            frameBoxShadowCssValue: "none",
          },
        },
      },
      sidebar: [
        {
          label: "Guides",
          items: [{ autogenerate: { directory: "guides" } }],
        },
        {
          label: "Language Reference",
          items: [{ autogenerate: { directory: "reference/language" } }],
        },
        {
          label: "Builtin API",
          items: [{ autogenerate: { directory: "reference/builtins" } }],
        },
        {
          label: "Device API",
          items: [{ slug: "reference/devices" }, ...deviceGroups],
        },
      ],
      editLink: {
        baseUrl: "https://github.com/maustec/mt-sdk/edit/main/docs/",
      },
    }),
  ],
});
