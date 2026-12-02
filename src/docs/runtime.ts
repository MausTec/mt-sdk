/**
 * Runtime documentation renderer.
 *
 * Converts mt-runtimes API descriptors into DocEntry objects and Starlight-
 * compatible markdown. This is the bridge between the runtime data and
 * every documentation consumer.
 */

import type {
  ApiDescriptor,
  HostFunctionDescriptor,
  EventDescriptor,
  ArgDescriptor,
} from "@maustec/mt-runtimes";

/**
 * Render a host function descriptor as a card. Badges (permission, return type)
 * sit under the heading so the details can be skimmed before reading the body.
 * `level` is the heading depth, which depends on whether a module heading precedes it.
 * TODO: Ensure this has been updated to match the latest arg parsnig/variadic action of the runtime.
 */
export function renderFunctionDoc(fn: HostFunctionDescriptor, level = 4): string {
  const lines: string[] = [];

  lines.push(`<section class="api-card api-fn">`);
  lines.push("");
  lines.push(`${"#".repeat(level)} \`${fn.name}\``);
  lines.push("");

  const badges: string[] = [];
  if (fn.permission) badges.push(badge(fn.permission, "perm", "Permission required"));
  if (fn.returns) badges.push(badge(`→ ${fn.returns.type}`, "type", "Return type"));
  if (fn.variadic) badges.push(badge("variadic", "muted", "Accepts additional arguments"));
  if (badges.length > 0) {
    lines.push(badgeRow(badges));
    lines.push("");
  }

  // Signature line
  const formatted = (fn.args ?? []).map(formatArg);
  if (fn.variadic) formatted.push("...");
  const ret = fn.returns ? ` → ${fn.returns.type}` : "";
  lines.push(`\`\`\`ts\n${fn.name}(${formatted.join(", ")})${ret}\n\`\`\``);
  lines.push("");

  if (fn.description) {
    lines.push(fn.description);
    lines.push("");
  }

  // Arguments table
  if (fn.args && fn.args.length > 0) {
    lines.push("**Arguments**");
    lines.push("");
    lines.push("| Name | Type | | Description |");
    lines.push("|------|------|---|-------------|");
    for (const arg of fn.args) {
      const req = arg.optional ? badge("optional", "muted") : badge("required", "required");
      lines.push(`| \`${arg.name}\` | \`${arg.type}\` | ${req} | ${arg.description ?? "—"} |`);
    }
    lines.push("");
  }

  // The return type is already a badge; only add a block when there is more to say.
  if (fn.returns?.description) {
    lines.push("**Returns**");
    lines.push("");
    lines.push(`\`${fn.returns.type}\` — ${fn.returns.description}`);
    lines.push("");
  }

  lines.push("</section>");
  lines.push("");

  return lines.join("\n");
}

/**
 * Render an event descriptor as a card.
 */
export function renderEventDoc(event: EventDescriptor, level = 4): string {
  const lines: string[] = [];

  lines.push(`<section class="api-card api-event">`);
  lines.push("");
  lines.push(`${"#".repeat(level)} \`:${event.name}\``);
  lines.push("");

  const badges: string[] = [];
  if (event.module) badges.push(badge(event.module, "module", "Module"));
  if (event.permission) badges.push(badge(event.permission, "perm", "Permission required"));
  if (badges.length > 0) {
    lines.push(badgeRow(badges));
    lines.push("");
  }

  if (event.description) {
    lines.push(event.description);
    lines.push("");
  }

  if (event.payload && event.payload.length > 0) {
    lines.push("**Payload**");
    lines.push("");
    lines.push("| Field | Type | Description |");
    lines.push("|-------|------|-------------|");
    for (const field of event.payload) {
      lines.push(`| \`${field.name}\` | \`${field.type}\` | ${field.description ?? "—"} |`);
    }
    lines.push("");
  }

  // MTP usage hint
  lines.push("**MTP usage**");
  lines.push("");
  lines.push("```mtp");
  lines.push(`on :${event.name} do`);
  if (event.payload && event.payload.length > 0) {
    lines.push(`  # Available in $_ : ${event.payload.map((p) => p.name).join(", ")}`);
  }
  lines.push(`  log "${event.name} fired"`);
  lines.push("end");
  lines.push("```");
  lines.push("");

  lines.push("</section>");
  lines.push("");

  return lines.join("\n");
}

/**
 * Render a full API descriptor as a complete markdown page body.
 */
export function renderApiPage(api: ApiDescriptor): string {
  const lines: string[] = [];

  const meta = [badge(`API v${api.version}`, "brand")];
  if (api.sku) meta.push(badge(api.sku, "module", "SKU"));
  meta.push(badge(count(api.functions.length, "function"), "muted"));
  meta.push(badge(count(api.events.length, "event"), "muted"));
  lines.push(badgeRow(meta, "api-meta"));
  lines.push("");

  // Group functions by module
  const fnByModule = groupByModule(api.functions);
  if (api.functions.length > 0) {
    lines.push("## Host Functions");
    lines.push("");
    for (const [mod, fns] of fnByModule) {
      if (mod) {
        lines.push(`### \`${mod}\``);
        lines.push("");
      }
      for (const fn of fns) {
        lines.push(renderFunctionDoc(fn, mod ? 4 : 3));
      }
    }
  }

  // Group events by module
  const evByModule = groupByModule(api.events);
  if (api.events.length > 0) {
    lines.push("## Events");
    lines.push("");
    for (const [mod, events] of evByModule) {
      if (mod) {
        lines.push(`### ${mod} events`);
        lines.push("");
      }
      for (const ev of events) {
        lines.push(renderEventDoc(ev, mod ? 4 : 3));
      }
    }
  }

  return lines.join("\n");
}

/**
 * Generate Starlight-compatible frontmatter + body for a device API page.
 */
export function renderDevicePage(
  api: ApiDescriptor,
  productName: string,
  sidebar?: { label: string; order: number },
): string {
  const lines: string[] = [];

  lines.push("---");
  lines.push(`title: "${productName} v${api.version}"`);
  lines.push(`description: "API reference for ${productName} firmware ${api.version}"`);
  lines.push("editUrl: false");
  if (sidebar) {
    lines.push("sidebar:");
    lines.push(`  label: "${sidebar.label}"`);
    lines.push(`  order: ${sidebar.order}`);
  }
  lines.push("---");
  lines.push("");
  lines.push(renderApiPage(api));

  return lines.join("\n");
}

/**
 * Generate Starlight-compatible frontmatter + body for the builtins page.
 */
export function renderBuiltinsPage(api: ApiDescriptor): string {
  const lines: string[] = [];

  lines.push("---");
  lines.push(`title: "Plugin Runtime Builtins v${api.version}"`);
  lines.push(`description: "Core builtin operations available on all platforms running Runtime ${api.version}+"`);
  lines.push("editUrl: false");
  lines.push("---");
  lines.push("");
  lines.push(`These operations are available on **every** platform that ships Runtime ${api.version} or later.`);
  lines.push("");
  lines.push(renderApiPage(api));

  return lines.join("\n");
}

// --- Helpers -----------------------------------------------------------------

type BadgeKind = "brand" | "perm" | "type" | "module" | "required" | "muted";

/** Inline badge; styled by `.badge-*` rules in docs/src/styles/custom.css. */
function badge(text: string, kind: BadgeKind, title?: string): string {
  const escaped = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const titleAttr = title ? ` title="${title}"` : "";
  return `<span class="badge badge-${kind}"${titleAttr}>${escaped}</span>`;
}

function badgeRow(badges: string[], extraClass = ""): string {
  const classes = ["api-badges", extraClass].filter(Boolean).join(" ");
  return `<div class="${classes}">${badges.join("")}</div>`;
}

function count(n: number, noun: string): string {
  return `${n} ${noun}${n === 1 ? "" : "s"}`;
}

function formatArg(arg: ArgDescriptor): string {
  const opt = arg.optional ? "?" : "";
  return `${arg.name}${opt}: ${arg.type}`;
}

function groupByModule<T extends { module?: string }>(
  items: T[],
): [string | undefined, T[]][] {
  const groups = new Map<string | undefined, T[]>();
  for (const item of items) {
    const key = item.module;
    const list = groups.get(key) ?? [];
    list.push(item);
    groups.set(key, list);
  }
  return [...groups.entries()];
}
