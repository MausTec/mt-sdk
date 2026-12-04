---
title: "Control Flow"
description: "if/unless branches, while/until/for loops, early return, and one-line postfix conditions."
sidebar:
  order: 10
related: [operators, functions, events]
---

Control flow uses `do ... end` blocks and works the same inside handlers and `def` functions. There is no `else if`; nest an `if` inside `else` instead.

## `if` and `unless`

```mtp
if speed >= config.threshold do
  log "fast"
else
  log "slow"
end
```

`unless` runs its block when the condition is false, and may also have an `else`:

```mtp
unless config.enabled do
  return
end
```

## Postfix conditions

A single statement can take its condition after it. This reads well for guards:

```mtp
log "locked" if $locked
log "ready" unless $busy
i -= 1 while i > 0
```

## Loops

`while` repeats while its condition is true; `until` repeats while it is false:

```mtp
int i
while i < 10 do
  i += 1
end

until i == 0 do
  i -= 1
end
```

`for` counts through a range, **inclusive** of both ends. Declare the loop variable first:

```mtp
int i
for i in 0..7 do
  $samples[i] = 0
end
```

`for` can also walk the elements of an array:

```mtp
int v
int total
for v in $samples do
  total += v
end
```

Plugins run on a device with a main loop and extremely limited resources, so keep loops short and bounded. A loop that never ends will stall the device.

## `return`

`return` leaves the current function or handler early. In a [`def`](doc:functions) it can carry a value:

```mtp
def clamp(int value, int hi): int do
  if value > hi do
    return hi
  end
  return value
end
```

## Conditions

A condition is any comparison or `bool` value, joined with `and`, `or` and `not`. See [Operators](doc:operators).

## Examples

### Branches and loops

```mtp title="plugin.mtp"
defplugin FlowDemo do
  @version      "1.0.0"
  @sdk_version  "~> 1.1.0"
  @type         "feature"
  @platforms    ["eom3k ~> 2.1.0"]
  @permissions  []

  config do
    bool enabled = true
    int threshold = 100
  end

  globals do
    int samples[8]
    bool locked = false
  end

  def reset() do
    int i
    for i in 0..7 do
      $samples[i] = 0
    end
  end

  def total(): int do
    int v
    int sum = 0
    for v in $samples do
      sum += v
    end
    return sum
  end

  on :speed_change with speed do
    unless config.enabled do
      return
    end

    if speed >= config.threshold do
      log "fast"
    else
      log "slow"
    end

    log "locked" if $locked
  end
end
```
