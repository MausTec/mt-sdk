---
title: "Pipes"
description: "The |> operator feeds each call's result into the next; $_ places it explicitly."
sidebar:
  order: 9
related: [functions, operators, variables]
---

The pipe operator `|>` takes the result of the expression on its left and gives it to the call on its right. The result of the final expression in the pipe is returned as the result of the pipe itself. A chain reads top to bottom, in the order things happen:

```mtp
speed |> to_string() |> concat("Vibrate:", $_, ";") |> ble_write()
```

This converts `speed` to a string, wraps it in a command, then sends it over BLE.

## How the value is passed

Each step in a chain is a function call with parentheses. The result of the previous step is available as `$_`:

- If the call's arguments **do not mention** `$_`, the previous result is passed as the **first argument**.
- If an argument **does** mention `$_`, the value goes exactly where you wrote it.

Compare these two steps:

```mtp
level |> to_string() |> concat("L", "!")        # concat(previous, "L", "!")
level |> to_string() |> concat("L", $_, "!")    # concat("L", previous, "!")
```

In the first, the string ends up *first*. Use `$_` whenever position matters, as in the Vibrate command above.

## Why use pipes

The runtime executes a plugin as a list of actions, and each action's result flows into the next. A pipe chain mirrors that directly, which keeps the compiled plugin small and fast. It also avoids temporary variables:

```mtp
# Without pipes
string text
text = to_string(speed)
text = concat("Vibrate:", text, ";")
ble_write(text)

# With pipes
speed |> to_string() |> concat("Vibrate:", $_, ";") |> ble_write()
```

## Naming a chain

A single-expression [`fn`](doc:functions) can hold a pipe chain, giving it a name you can reuse:

```mtp
fn vibrate_command = (int level) -> level |> to_string() |> concat("Vibrate:", $_, ";")
```

## Things to remember

- `$_` is overwritten at every step. If you need an earlier result later in the chain, assign it to a variable first (psst, the `set` builtin does this, but be mindful of scope! FNs don't have scope!).
- Every step after `|>` must be a call with parentheses, not a bare value.
- The head of the chain can be any expression: a variable, a literal, a call.

## Examples

### A pipe chain and its compiled JSON

Not that you should be writing or minding JSON too much, but as a demonstration of why Pipes are efficient in our runtime, consider: Each step becomes one action, with the result flowing through $_.

```mtp title="plugin.mtp"
defplugin PipeDemo do
  @version      "1.0.0"
  @sdk_version  "~> 1.1.0"
  @type         "feature"
  @platforms    ["eom3k ~> 2.1.0"]
  @permissions  []

  on :speed_change with speed do
    speed |> to_string() |> concat("Speed: ", $_) |> log()
  end
end
```

```json title="plugin.json"
{
    "name": "pipe-demo",
    "version": "1.0.0",
    "sdk_version": "~> 1.1.0",
    "type": "feature",
    "platforms": [ "eom3k ~> 2.1.0" ],
    "permissions": [ ],
    "display_name": "PipeDemo",
    "events": {
        "speed_change": {
            "vars": [ ],
            "actions": [
                { "set": "$speed" },
                { "to_string": "$_" },
                { "concat": [ "Speed: ", "$_" ] },
                { "log": "$_" }
            ],
            "args": [ "speed" ]
        }
    }
}
```
