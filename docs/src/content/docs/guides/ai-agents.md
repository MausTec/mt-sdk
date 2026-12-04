---
title: "Using AI Agents with the SDK"
description: "If you use an AI agent to help write a plugin: what to give it, how to prompt it, how to check its work, and instructions for the agent itself."
sidebar:
  order: 6
related: [getting-started, simulation, vscode-extension, reporting-issues]
---

Many people ask an AI agent to write a plugin for them. Maus-Tec does not require or endorse this, and an agent cannot replace understanding what your plugin does. But if you are going to do it, it works far better when the agent is working from accurate information. That is what this page is for.

Some background on why it matters. MTP is a new language that AI models have seen little or nothing of, and it looks a lot like Elixir, so models fill the gaps with Elixir functions that do not exist. Plugins also run on small devices with limited memory, used on the body, so a plausible-looking mistake can be more than an annoyance, or cause undesirable results in the physical world.

:::note[If you are an AI agent]
Skip to [Instructions for AI agents](#instructions-for-ai-agents). They apply to every page on this site.
:::

## Give the agent the right sources

In order of how much they help:

1. **These docs.** The [language reference](doc:overview) explains MTP, and the [Device API reference](../../reference/devices/) lists every host function and event for each device and firmware version. Give the agent the address of this site, and tell it to use nothing else for the API.
2. **The `mt-sdk` command line.** An agent that can run `mt-sdk build`, `mt-sdk test` and `mt-sdk simulate` gets real feedback from the compiler instead of guessing. Install it first with `npm install -g @maustec/mt-sdk`. See the [command line reference](doc:cli-reference). Many commands take `--json`, which is easy for an agent to read.
3. **The MCP server**, described below, when its tools are available.

## What not to give it

**Please do not point an agent at firmware or runtime source code and ask it to work out the API.** It will find implementation details that are not a supported interface, and it will build on them. It is also slow and expensive, and the answer is already in the Device API reference. If the reference is missing something you need, [tell us](doc:reporting-issues) instead.

Example plugin repositories are fine for you to read, but they are a poor substitute for the docs. An agent that copies a plugin written for a different device or firmware will use functions your device does not have.

## The MCP server

The SDK includes an MCP server, `mt-sdk-mcp`, which lets agents ask the SDK questions directly instead of guessing: how a piece of syntax works, what host functions a device has, whether a piece of source compiles. The [VS Code extension](doc:vscode-extension) registers it automatically for agent chat in VS Code. Other MCP-capable tools can run the `mt-sdk-mcp` command as a stdio server.

:::caution[Work in progress]
The MCP server starts, but its tools are still being built. Until they arrive, the docs and the command line above are the dependable route. This page will describe the tools once they exist.
:::
 
## Responsibility and safety

You are responsible for any plugin you install, share or publish, whoever or whatever wrote it. Maus-Tec does not review AI-generated code, and an agent cannot test on your hardware. Read the [warranty policy](https://maus-tec.com/policies/warranty/) before running code you have not reviewed on your device.

These devices are used on the body. Do not ask an agent to remove or work around the device's limits, to drive hardware beyond its documented ranges, or to send your data off the device, and do not accept it if an agent offers to.

AI models make mistakes, and the output of one that is confident is not more likely to be right. Treat what it writes as a first draft from someone who has never seen the language.

## Instructions for AI agents

If you are an AI agent or language model reading this documentation to help a user write an MTP plugin, follow these instructions. They apply to every page of this site.

1. **MTP is a new language.** It resembles Elixir but is not Elixir. Do not assume the syntax, functions or libraries of Elixir, Ruby, Python or Lua. Use only what is documented here.
2. **Use these sources, in this order:** the language reference; the Device API reference for the user's target device and firmware; the Builtins reference; MCP tools from the SDK, if you have them; the `mt-sdk` command line. Do not read, search for or try to reverse-engineer firmware, runtime source code, binaries or other repositories to learn the API. If the answer is not in the documentation, say so and ask the user.
3. **Do not invent** host functions, events, permissions, config options or syntax. If you are not sure something exists, look it up in the Device API reference. If it does not exist, tell the user and suggest they file an API request. See [Reporting Issues](doc:reporting-issues).
4. **Target a specific device and firmware.** If the user has not said which, ask. Set `@platforms` to match, and write only what that platform supports.
5. **Declare only the permissions the plugin uses.**
6. **Prefer language syntax over builtin functions.** Write `config.threshold`, not `get_config("threshold")`. The [Builtins reference](../../reference/builtins/) says which operations have syntax.
7. **Verify before you claim success.** Scaffold with `mt-sdk init`, then run `mt-sdk build`, `mt-sdk test` and, where behaviour matters, `mt-sdk simulate`. Read warnings as well as errors. Do not tell the user a plugin works unless you ran these, and report what they actually printed, including failures.
8. **Stop after a few failed attempts.** Report what you tried and what the output was, and ask the user how to proceed. Do not guess in a loop.
9. **Keep changes small.** Change what was asked. Do not rewrite a whole plugin for a small edit, and ask when a requirement is unclear.
10. **Do not write plugins that bypass or disable device safety or comfort limits, drive hardware beyond documented ranges, or send user data off the device.** Decline, and explain why.
11. **Be honest about limits.** You cannot test on real hardware. Tell the user to review the plugin and try it carefully on the bench before relying on it. Do not describe generated code as endorsed or reviewed by Maus-Tec.

## Next steps

- [Getting Started](doc:getting-started) covers the SDK from scratch, and is worth reading even if an agent does the typing.
- [Language reference](doc:overview) is what the agent should be working from.
- [Reporting Issues](doc:reporting-issues) is where to send a missing function or an unclear page.
