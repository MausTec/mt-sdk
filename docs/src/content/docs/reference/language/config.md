---
title: "Configuration"
description: "The config block declares user-adjustable settings with a type, default and optional min/max."
sidebar:
  order: 2
related: [globals, types, testing]
---

The `config do ... end` block declares settings the user can change from the device or the Hub. Each entry has a type, a name and a default value, and may add `min` and `max` limits after a comma.

```mtp
config do
  # Vibration Max Level
  int max_level = 20, min: 0, max: 20

  # Enable the alert
  bool enabled = true

  # Greeting shown on connect
  string greeting = "hello"
end
```

## Labels

The comment on the line directly above an entry is its **label**, the text shown in the settings UI. Write it for end users: "Vibration Max Level", not "max_level".

## Reading a setting

Read a setting anywhere in your plugin with `config.name`:

```mtp
fn map_speed = (int arg) -> round(arg * config.max_level / 255)
```

Config values are read-only at runtime; a plugin cannot assign to `config.name`.

## Rules

- Supported types are `int`, `bool` and `string`. See [Types](doc:types).
- `min` and `max` must be literal numbers, and only make sense for `int` settings.
- In a test file, a `config do ... end` block overrides defaults for a single test. See [Testing](doc:testing).

Use [globals](doc:globals) instead when the plugin itself needs to change the value.

## Examples

### Config driving a handler

```mtp title="plugin.mtp"
defplugin ConfigDemo do
  @version      "1.0.0"
  @sdk_version  "~> 1.1.0"
  @type         "feature"
  @platforms    ["eom3k ~> 2.1.0"]
  @permissions  []

  config do
    # Enable the alert
    bool enabled = true

    # Speed that triggers the alert
    int threshold = 200, min: 0, max: 255
  end

  on :speed_change with speed do
    if config.enabled and speed >= config.threshold do
      log "Over the threshold"
    end
  end
end
```
 