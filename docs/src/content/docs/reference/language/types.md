---
title: "Types"
description: "MTP has three types: int, bool and string. Arrays are fixed-size."
sidebar:
  order: 4
related: [variables, operators, globals]
---

MTP has three types, written as keywords in declarations.

| Type | Holds | Literals |
|------|-------|----------|
| `int` | Whole numbers | `0`, `42`, `255` |
| `bool` | True or false | `true`, `false` |
| `string` | Text | `"Vibrate:10;"` |

Types are written wherever something is declared: config entries, globals, local variables, and function parameters.

```mtp
config do
  int max_level = 20
end

globals do
  bool running = false
end

def send(string command, int level) do
  string text = "Level:"
end
```

## Strings

Strings use double quotes. The only escape sequences are `\"` for a quote and `\\` for a backslash. Join strings with the `<>` operator, or with the `concat` function:

```mtp
string greeting = "Hello, " <> "world"
```

Numbers are not converted to strings automatically. Use `to_string`:

```mtp
string text = "Level " <> to_string(level)
```

## Arrays

Globals and locals can be fixed-size arrays. Put the size in brackets after the name and index with `[i]`:

```mtp
globals do
  int samples[8]
end
```

See [Globals](doc:globals) for reading and writing elements.

## Constants

Prefix a local declaration with `const` to make it read-only:

```mtp
const int limit = 255
```

## Types and host functions

Host functions declare the types they accept and return. The Device API reference lists them for each device and firmware version.

## Examples

### Types in declarations

```mtp title="plugin.mtp"
defplugin TypesDemo do
  @version      "1.0.0"
  @sdk_version  "~> 1.1.0"
  @type         "feature"
  @platforms    ["eom3k ~> 2.1.0"]
  @permissions  []

  config do
    int max_level = 20
    string prefix = "Level "
  end

  globals do
    bool running = false
    int samples[8]
  end

  def describe(int level) do
    const int limit = 255
    string text = "Level " <> to_string(level)
    log text
  end

  on :tick do
    describe(10)
  end
end
```
