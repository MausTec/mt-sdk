---
title: "Reporting Issues"
description: "Where and how to report runtime bugs, API requests, SDK bugs and documentation problems, and what to include."
sidebar:
  order: 7
related: [simulation, ai-agents, getting-started]
---

Found a bug, or missing something you need? Open an issue on GitHub:

**[github.com/MausTec/mt-sdk/issues](https://github.com/MausTec/mt-sdk/issues)**

A good report gets fixed faster, and this page explains what makes one good.

## Which kind of report is it?

| It is... | For example | Report it |
|----------|-------------|-----------|
| A **runtime bug** | A plugin compiles but behaves differently from these docs, in the simulator or on a device. A host function returns the wrong thing | [SDK issues](https://github.com/MausTec/mt-sdk/issues) |
| An **API request** | You need a host function, event or permission that does not exist, or one that exists but is missing a detail you need | [SDK issues](https://github.com/MausTec/mt-sdk/issues) |
| An **SDK bug** | The compiler rejects valid code, the CLI crashes, the VS Code extension shows wrong errors | [SDK issues](https://github.com/MausTec/mt-sdk/issues) |
| A **documentation problem** | Something is wrong, unclear or missing. Every docs page has an **Edit page** link too | [SDK issues](https://github.com/MausTec/mt-sdk/issues) |
| A **hardware or firmware problem** | The device itself misbehaves with no plugin installed | [Maus-Tec support](https://support.maustec.io) |
| A problem in **someone else's plugin** | A plugin you installed from elsewhere misbehaves | The author of that plugin |

Search the existing issues first. Adding detail to an open issue helps more than a duplicate.

:::caution[Security problems] 
If you think you found a security vulnerability, do not post it in a public issue. Contact Maus-Tec through the [support portal](https://support.maustec.io) and describe it there.
:::

## What to include

Fill these in and most reports can be reproduced straight away:

- **What you were trying to do.** One sentence of intent is more useful than the fix you had in mind.
- **What you expected, and what happened.** Include the exact error text.
- **The smallest plugin that shows it.** Cut your plugin down until removing anything else makes the problem disappear, then paste it.
- **The commands you ran.** For example `mt-sdk simulate -e speed_change --arg 250`.
- **Versions.** Output of `mt-sdk --version` and `node --version`, your operating system, and the target device and firmware version.
- **Output.** Paste the text of the failing command. For runtime behaviour, the trace from `mt-sdk simulate --json` is the most useful thing you can attach. See [Simulating Events](doc:simulation).

Here is a template you can paste:

````markdown
**What I was trying to do**

**What I expected**

**What happened** (include exact error text)

**Smallest plugin that shows it**

```mtp
...
```

**Commands run**

**Versions**
- mt-sdk:
- Node:
- OS:
- Device / firmware:
````

## Runtime bugs

The runtime is the part that executes your plugin, on the device and in `mt-sdk simulate` and `mt-sdk test`. If it does not match what the documentation says, say which documentation page and quote the sentence. Say whether you saw it in the simulator, on a device, or both, because that tells us where to look.

## API requests

Describe the problem you are solving before the function you want. "I need to know when the battery of a connected accessory is low, so I can warn the user" lets us find the right shape for it. "Add `get_battery()`" does not. Mention which device and firmware you need it on, and any permission you think it should sit behind.

## If an AI agent helped you write the report

Check every line yourself before submitting. Reports that describe things that did not happen, or that name functions that do not exist, cost the people who read them time. A short report in your own words is so much better than asking Claude to generate a college thesis on what it thinks went wrong. See [Using AI Agents with the SDK](doc:ai-agents).

## Be kind

Maintainers and other contributors are people. Please follow the project's [Code of Conduct](https://github.com/MausTec/mt-sdk/blob/main/CODE_OF_CONDUCT.md).
