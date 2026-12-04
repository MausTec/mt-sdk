---
title: "Plugin Structure and Metadata"
description: "The defplugin block, its @metadata attributes, and the match block for BLE drivers."
sidebar:
  order: 1
related: [config, events, overview]
---

Every plugin is one `defplugin` block. The name after `defplugin` is a PascalCase identifier, and it determines the plugin's package name: `LovenseMaxDriver` becomes `lovense-max-driver`.

```mtp
defplugin LovenseDriver do
  @display_name "Lovense Driver"
  @version      "1.0.0"
  @sdk_version  "~> 1.1.0"
  @type         "ble_driver"
  @description  "BLE driver for Lovense single vibration motor toys"
  @author       "Maus-Tec Electronics"
  @license      "MIT"
  @platforms    ["eom3k >= 2.0.2"]
  @permissions  ["ble:write"]

  match do
    ble_name_prefix "LVS-"
  end

  on :speed_change with speed do
    speed |> to_string() |> concat("Vibrate:", $_, ";") |> ble_write()
  end
end
```

## Metadata

Metadata is a list of `@name value` attributes at the top of the block. Scalars are strings; `@platforms` and `@permissions` are lists.

| Attribute | Value | Notes |
|-----------|-------|-------|
| `@display_name` | string | Shown to users. Defaults to the plugin name. |
| `@version` | string | The plugin's own version, e.g. `"1.0.0"`. |
| `@sdk_version` | string | The SDK version the plugin targets, e.g. `"~> 1.1.0"`. |
| `@type` | string | `"feature"`, `"ble_driver"` or `"app"`. |
| `@description` | string | One-line summary, shown in the Hub. |
| `@author` | string | Author or organisation. |
| `@license` | string | SPDX identifier such as `"MIT"`. |
| `@repository` | string | URL of the source repository. |
| `@platforms` | list of strings | Devices and firmware the plugin supports. |
| `@permissions` | list of strings | Capabilities the plugin needs. |

### Platforms

Each entry names a device SKU and an optional firmware version requirement: `"eom3k"`, `"eom3k >= 2.0.2"` or `"eom3k ~> 2.1.0"`. The compiler uses these to decide which host functions and events exist, so a plugin that calls a function only present in 2.1 should say so here.

### Permissions

Host functions that touch hardware or the UI are gated by permissions such as `ble:write`, `motor:write` or `ui:notify`. Declare each one your plugin uses in `@permissions`. The compiler reports:

- an **error** when a function needs a permission you did not declare, and
- a **warning** when you declare a permission that nothing uses.

## The match block

BLE drivers use `match do ... end` to tell the device which hardware the plugin applies to. Each line is a predicate. The most common is `ble_name_prefix`, which matches devices whose advertised BLE name starts with the given text. The other available predicates are `ble_name`, `vid`, `pid` and `serial`.

Plugins of type `"feature"` do not need a `match` block, as those are automatically loaded as background event handlers.

## Examples

### A feature plugin with a permission

Declares ui:notify because it calls notify(), and requires firmware 2.1 where that function exists.

```mtp title="plugin.mtp"
defplugin WoahThereBuddy do
  @display_name "Woah There Buddy"
  @version      "0.1.0"
  @sdk_version  "~> 1.1.0"
  @type         "feature"
  @description  "Speed based alert."
  @author       "Your Name"
  @license      "MIT"
  @platforms    ["eom3k ~> 2.1.0"]
  @permissions  ["ui:notify"]

  on :speed_change with speed do
    if speed >= 100 do
      notify("Slow down!")
    end
  end
end
```
