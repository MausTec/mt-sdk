---
title: "Globals"
description: "The globals block declares plugin state that persists between events, read and written with a $ prefix."
sidebar:
  order: 3
related: [variables, config, types]
---

A plugin handles one event at a time, and its local variables disappear when the handler returns. To remember something between events, declare a **global** in a `globals do ... end` block. Globals will be reset when the device resets or the plugin reloads.

```mtp
globals do
  # 0 = idle, 1 = running
  int state = 0
  string last_error = ""
  int samples[8]
end
```

Every global needs a type and a name. Scalars need an initial value; arrays do not.

## Reading and writing

Globals are always written with a leading `$`, which keeps them visually distinct from locals and config:

```mtp
on :tick do
  if $state == 0 do
    $state = 1
  end
  $ticks += 1
end
```

```mtp
$state = 1        # assign
$count += 1       # compound assignment: += -= *= /=
```

## Arrays

Declare a fixed-size array with the size in brackets. Elements are read and written with an index:

```mtp
globals do
  int samples[8]
end

on :tick do
  int first
  $samples[0] = 42
  first = $samples[0]
end
```

Arrays have a fixed size, so choose it with the largest case in mind. Because `for` loops can iterate a range, filling or scanning an array is usually a loop. See [Control flow](doc:control-flow).

## Globals versus config

| | `config` | `globals` |
|-|-----------|-----------|
| Set by | The user | The plugin |
| Read as | `config.name` | `$name` |
| Writable at runtime | No | Yes |
| Appears in settings UI | Yes | No |

## Examples

### Counting events

A global counter survives across handler calls and a second global remembers the last state.

```mtp title="plugin.mtp"
defplugin Counter do
  @version      "1.0.0"
  @sdk_version  "~> 1.1.0"
  @type         "feature"
  @platforms    ["eom3k ~> 2.1.0"]
  @permissions  []

  globals do
    int ticks = 0
    int samples[8]
  end

  on :tick do
    $ticks += 1
    $samples[0] = $ticks
  end
end
```
