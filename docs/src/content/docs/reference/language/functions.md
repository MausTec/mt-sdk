---
title: "Functions"
description: "Define reusable logic with fn (one expression) or def (a full block of statements)."
sidebar:
  order: 7
related: [events, pipes, variables]
---

Plugins define their own functions in two forms. Both are called with positional arguments, and the compiler checks the number of arguments at each call.

## `fn`: a single expression

`fn` defines a function whose body is one expression. The value of the expression is the return value. This allows for optimizations such as embedding the expression statement inline. Think of them as things that will evetually be inlined when you call it. They have no local variables or scope.

```mtp
# Maps a 0-255 speed value to a 0-max_level motor command value.
fn map_speed = (int arg) -> round(arg * config.max_level / 255)
```

Because a pipe chain is a single expression, `fn` is a good way to give a name to a transformation:

```mtp
fn vibrate_command = (int level) -> level |> to_string() |> concat("Vibrate:", $_, ";")
```

You can declare a return type after the parameter list: `fn double = (int x): int -> x * 2`. We really like when you use types.

## `def`: a block of statements

`def` defines a function with a body of statements. It can declare locals, branch, loop, and `return` a value. Unlike `fn`, this opens a new scope and performs a proper jump. You can think of this as a normal subroutine.

```mtp
# Clamp a value into a range.
def clamp(int value, int lo, int hi): int do
  if value < lo do
    return lo
  end
  if value > hi do
    return hi
  end
  return value
end
```

The return type (`: int`) is optional, and so is `return`. A `def` with no `return` just runs its final statement. Use `def` when the function has an effect, such as sending a command or changing a global.

## Calling

```mtp
on :speed_change with speed do
  int level
  level = clamp(speed, 0, config.max_level)
  send_level(level)
end
```

A function can call functions defined in the same plugin as well as host functions from the device. Parameters are positional: there are no named or optional arguments.

## Documentation comments

A comment on the lines directly above a `fn` or `def` is its documentation. The editor shows it when you hover the function.

## Choosing between them

| Use `fn` when | Use `def` when |
|--------------|---------------|
| The function is one expression | You need several statements |
| It has no side effects | It writes globals or calls effectful host functions |
| You want a named pipe chain | You need locals, loops or early `return` |

## Examples

### fn and def together

```mtp title="plugin.mtp"
defplugin FunctionDemo do
  @version      "1.0.0"
  @sdk_version  "~> 1.1.0"
  @type         "feature"
  @platforms    ["eom3k ~> 2.1.0"]
  @permissions  []

  config do
    int max_level = 20
  end

  # Maps a 0-255 speed value to a 0-max_level command value.
  fn map_speed = (int arg): int -> arg * config.max_level / 255

  # Clamp a value into a range.
  def clamp(int value, int lo, int hi): int do
    if value < lo do
      return lo
    end
    if value > hi do
      return hi
    end
    return value
  end

  on :speed_change with speed do
    int level
    level = clamp(map_speed(speed), 0, config.max_level)
    log "level: " <> to_string(level)
  end
end
```
