---
title: "MTP Language Reference"
description: "What MTP is, what a plugin file looks like, and where each part of the language is documented."
docId: overview
sidebar:
  order: 0
related: [defplugin, events, getting-started]
---

MTP (Maus-Tec Plugin) is a small language for writing plugins for Maus-Tec devices such as the Edge-o-Matic 3000. A plugin describes how a device should react to events: a Bluetooth connection, a speed change from the app, a periodic tick, etc. You write plugins in `.mtp` files, and the SDK compiles them to the `plugin.json` that the device loads.

## The shape of a plugin

Everything lives inside one `defplugin Name do ... end` block:

```mtp
defplugin SpeedAlert do
  @display_name "Speed Alert"
  @version      "1.0.0"
  @sdk_version  "~> 1.1.0"
  @type         "feature"
  @platforms    ["eom3k ~> 2.1.0"]
  @permissions  []

  config do
    # Speed that triggers the alert
    int threshold = 200, min: 0, max: 255
  end

  globals do
    int alerts = 0
  end

  on :speed_change with speed do
    if speed >= config.threshold do
      $alerts += 1
      log "Slow down!"
    end
  end
end
```

By convention the parts appear in the order below, though the compiler accepts them in any order.

| Part | Purpose | Documented in |
|------|---------|---------------|
| `@metadata` | Name, version, target platforms, permissions | [Plugin structure](doc:defplugin) |
| `match do ... end` | Which hardware a driver applies to | [Plugin structure](doc:defplugin) |
| `config do ... end` | Settings the user can change | [Configuration](doc:config) |
| `globals do ... end` | State that persists between events | [Globals](doc:globals) |
| `fn` and `def` | Reusable functions | [Functions](doc:functions) |
| `on :event do ... end` | Event handlers: the plugin's logic | [Events](doc:events) |

## The language at a glance

- **Elixir-flavoured.** Blocks open with `do` and close with `end`. There are no braces or semicolons, and a statement ends at the end of its line.
- **Comments** start with `#` and run to the end of the line. A comment directly above a `config` or `globals` entry, or a `def`/`fn`, becomes its label or documentation.
- **Strings** use double quotes. The only escapes are `\"` and `\\`.
- **Calls** can use parentheses (`to_string(speed)`) or leave them off for a single argument list (`log "connected"`).
- **Pipes** (`|>`) chain calls so data reads top to bottom. See [Pipes](doc:pipes).
- **Three types**: `int`, `bool` and `string`. See [Types](doc:types).

## Topics

- [Plugin structure and metadata](doc:defplugin)
- [Configuration](doc:config)
- [Globals](doc:globals)
- [Types](doc:types)
- [Variables and scope](doc:variables)
- [Operators](doc:operators)
- [Functions](doc:functions)
- [Events](doc:events)
- [Pipes](doc:pipes)
- [Control flow](doc:control-flow)
- [Testing](doc:testing)

## Where the host functions come from

Functions such as `log`, `ble_write` or `set_motor_speed` are not part of the language itself. They are provided by the device runtime, and which ones exist depends on the device and firmware version listed in `@platforms`. The Device API reference in the docs site lists them, and `mt-sdk build` checks your calls against the platforms you declare.

## Editor support

The "Maus-Tec Plugin Syntax" VS Code extension adds syntax highlighting and live error checking for `.mtp` files. If your editor has no MTP support, rendering `.mtp` files as Elixir gives a reasonable approximation.
