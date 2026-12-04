---
title: "Installing the VS Code Extension"
description: "Install Maus-Tec Plugin Syntax for highlighting, live error checking and hover docs in .mtp files, and see what it does and does not do."
sidebar:
  order: 1
related: [getting-started, ai-agents, cli-reference]
---

**Maus-Tec Plugin Syntax** is the VS Code extension for MTP. It makes `.mtp` files much easier to work with. It offers realtime syntax highlighting, error and warning squiggles, documentation on hover, and more. Basically, you see mistakes as you type instead of when you run `mt-sdk build`.

## What it does

| Feature | Applies to | What you get |
|---------|-----------|--------------|
| Syntax highlighting | `.mtp` and `.test.mtp` files | Keywords, events, strings, config and globals each get their own colour |
| Highlighting in Markdown | ` ```mtp ` and ` ```mtp-test ` code blocks in `.md` files | The same colours while editing READMEs and docs |
| Live error checking | `.mtp` files | Unknown variables, undefined functions, wrong argument counts and similar mistakes are underlined as you type |
| Hover information | `.mtp` files | Hover a config value, global or function to see its type, signature and the comment written above it |
| MCP server for AI agents | VS Code chat | Registers the SDK's MCP server so an agent can use SDK tools. See [Using AI Agents with the SDK](doc:ai-agents) |

Everything runs on your machine, this doesn't connect to a cloud server or anything. If you use an AI agent, that's between you and the agent. If you publish your plugin to Maus-Hub, clearly you're uploading data to our servers. 

## What it does not do
 
- **It does not include the `mt-sdk` command.** Building, testing, simulating and packaging happen in the terminal with the [CLI](doc:cli-reference). Install it with `npm install -g @maustec/mt-sdk`.
- **It does not run your plugin.** Use [`mt-sdk simulate`](doc:simulation) and [`mt-sdk test`](doc:testing).
- **Live error checking is for `.mtp` files only.** `.test.mtp` files get highlighting, and `mt-sdk test` reports their errors.

## Install

You need VS Code 1.101 or later.

1. Open the Extensions view (**Cmd+Shift+X** on macOS, **Ctrl+Shift+X** elsewhere).
2. Search for **Maus-Tec Plugin Syntax** and select **Install**.

Or install it from a terminal:

```bash
code --install-extension maus-tec.maus-tec-plugin-syntax
```

## Check that it works

Open a project containing a `plugin.mtp` file (`mt-sdk init my-plugin` creates one, see [Getting Started](doc:getting-started)).

1. Syntax highlighting should be on immediately. The language shown at the right of the status bar is **Maus-Tec Plugin**.
2. Add a line to an event handler that uses a name you never declared, such as `log missing_name`. It should be underlined within a moment, and hovering the underline explains the problem.
3. Remove the line again.

## In Markdown files

Fenced blocks tagged `mtp` are highlighted as MTP while you edit a Markdown file:

````markdown
```mtp
on :connect do
  log "connected"
end
```
````

Use `mtp-test` for blocks that contain a `deftest`. Attributes after the language are fine, such as ` ```mtp title="plugin.mtp" `.

## Troubleshooting

**No colours.** Check the language in the status bar. If it says Plain Text, the file is not named `*.mtp`. If it is correct, run **Developer: Reload Window** from the command pallette (pallate?) (the cmd+shift+p thing).

**No underlines.** Open **View -> Output** and choose **Maus-Tec Plugin Language Server** from the list. If it is missing, the extension is not active in this window. Reload the window, and make sure the extension is enabled for the workspace.

**Colours inside Markdown blocks are missing.** Make sure you installed a version of the extension that includes Markdown support, then reload the window. A plain ` ``` ` block without a language is never highlighted.

**You are not using VS Code.** MTP resembles Elixir, so rendering `.mtp` files as Elixir gives approximate highlighting. The TextMate grammar the extension uses is in the SDK repository under `vscode/syntaxes` if you want to adapt it.

## Installing a local build

If you are working on the SDK itself, build and install the extension from the repository root:

```bash
npm run vscode:install
```

This packages the extension and installs it over the Marketplace version (`--force`), then you reload the window. It needs the `code` command on your `PATH`: in VS Code, run **Shell Command: Install 'code' command in PATH**.

VS Code can update an extension back to the Marketplace version. To keep your local build, right-click **Maus-Tec Plugin Syntax** in the Extensions view and turn off **Auto Update**.
