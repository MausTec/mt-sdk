---
title: "Variables and Scope"
description: "Locals, $globals, config.settings, the $_ pipe accumulator and the $! error code, and where each is visible."
sidebar:
  order: 5
related: [globals, config, pipes]
---

MTP gives each kind of value its own syntax, so you can tell where a name comes from at a glance.

| Syntax | What it is | Writable | Lifetime |
|--------|-----------|----------|----------|
| `name` | Local variable or parameter | Yes | One call of a handler or function |
| `$name` | [Global](doc:globals) | Yes | The plugin's whole run |
| `config.name` | [Setting](doc:config) | No | The plugin's whole run |
| `$_` | Result of the previous [pipe](doc:pipes) step | By pipes only | Within a pipe chain |
| `$!` | Error code set by builtins on failure | No | Set by builtin calls |

## Locals

Declare a local with its type, and optionally an initial value, anywhere inside a handler or function body:

```mtp
on :tick do
  int elapsed
  int limit = 5000
  elapsed = millis() - $started
  if elapsed > limit do
    log "timeout"
  end
end
```

Rules:

- **Declare before use.** Assigning to or reading an undeclared name is an error.
- **Locals are per call.** They do not keep their value between events. Use a [global](doc:globals) for that.
- **Parameters and event bindings are locals.** In `def send(int level)` the name `level` is a local, and so is `speed` in `on :speed_change with speed`.
- **Hoisting.** The compiler hoists local declarations to the start of the function, so declare each name once.

## Assignment

```mtp
total = 0           # local
$state = 1          # global
total += 1          # also -=, *=, /=
$samples[2] = 9     # array element
```

Assigning to `config.name` is an error because settings are read-only.

## The accumulator

`$_` holds the value produced by the previous step of a pipe chain. See [Pipes](doc:pipes). 

## The error code

Builtins that can fail set `$!` to an error code that you can inspect after the call.

## Examples

### Locals, globals and config together

```mtp title="plugin.mtp"
defplugin ScopeDemo do
  @version      "1.0.0"
  @sdk_version  "~> 1.1.0"
  @type         "feature"
  @platforms    ["eom3k ~> 2.1.0"]
  @permissions  []

  config do
    # Milliseconds before timing out
    int timeout_ms = 5000
  end

  globals do
    int started = 0
  end

  on :connect do
    $started = millis()
  end

  on :tick do
    int elapsed
    elapsed = millis() - $started
    if elapsed > config.timeout_ms do
      log "timeout"
    end
  end
end
```
