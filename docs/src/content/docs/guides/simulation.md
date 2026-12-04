---
title: "Simulating Events"
description: "Run a plugin against events with mt-sdk simulate and read the execution trace, without a device."
sidebar:
  order: 2
related: [getting-started, testing, cli-reference]
---

`mt-sdk simulate` loads your plugin into the same runtime the device uses, fires events at it, and shows what happened. Host calls such as `log` or `ble_write` never reach hardware; they are recorded in an **execution trace** instead. Use it to explore behaviour and to find out why a plugin does something unexpected.

Use [`mt-sdk test`](doc:testing) for checks you want to keep. We highly encourage writing tests.

## A first simulation

Take this plugin:

```mtp title="plugin.mtp"
defplugin SpeedAlert do
  @display_name "Speed Alert"
  @version      "0.1.0"
  @sdk_version  "~> 1.1.0"
  @type         "feature"
  @platforms    ["eom3k ~> 2.1.0"]
  @permissions  []

  config do
    # Speed that triggers the alert
    int threshold = 200, min: 0, max: 255
  end
 
  on :speed_change with speed do
    if speed >= config.threshold do
      log "Slow down!"
    end
  end
end
```

From the plugin's folder, fire a `speed_change` event with the value 250:

```bash
mt-sdk simulate --event speed_change --arg 250
```

```
==> Loaded plugin: Speed Alert [feature]
==> Firing event: speed_change(250)
==> Event speed_change -> OK (acc=0)

==> Execution trace:
[     0ms] P0 EVT>  speed_change(0)
[     0ms] P0 >     get_config
[     0ms] P0 <     get_config
[     0ms] P0 >     if
[     0ms] P0 >     gte
[     0ms] P0 <     gte
[     0ms] P0 COND  if -> true
[     0ms] P0 >     log
[     0ms] P0 CALL  log("Slow down!")
[     0ms] P0 RET   log -> 0
[     0ms] P0 <     log
[     0ms] P0 EVT<  speed_change -> 0
```

## Reading the trace

Each line is one step the runtime took.

| Marker | Meaning |
|--------|---------|
| `EVT>` / `EVT<` | The event handler started and finished, with its result code |
| `>` / `<` | An action was entered and left. Your code compiles to a list of actions, so you see `get_config`, `if`, `gte` and so on rather than your source lines |
| `COND` | A condition was evaluated, and which way it went |
| `CALL` / `RET` | A host function was called with these arguments, and what it returned |
| `ERR!` | Something failed. The message says what |

Run it again with `--arg 10` and the `COND` line becomes `if -> false`, with no `log` call after it.

## Options

| Option | What it does |
|--------|--------------|
| `-e, --event <events...>` | The event or events to fire, in order. **Always set this.** |
| `--arg <args...>` | The argument for each event, in order. Whole numbers only. One value is reused for every event |
| `-a, --api <sku>` | The device whose host functions to simulate, such as `EOM3K` (the default) |
| `--no-trace` | Show only the result of each event |
| `--live` | Print trace lines as they happen, which helps when a plugin hangs |
| `--json` | Print the trace as JSON, for scripts and for agents |
| `[path]` | A `.mtp` or compiled `plugin.json` file. Without one, it looks in the current folder |

Fire several events in one run to check sequences:

```bash
mt-sdk simulate -e connect speed_change --arg 0 250
```

## Things to know

**You must name the event.** The default event is not one most plugins handle. If your plugin has no handler for the event you fire, you get `error code -1` and an empty trace. Check the event name against the [Device API reference](../../reference/devices/).

**Host functions are stubs.** They record the call and return a default value, so a trace shows what your plugin would have asked the device to do, not what the device would have done. Arguments are whole numbers only, so events that carry text or several values cannot be fully reproduced. Because of this, host functions may not return a value your plugin expects. Simulate is for exploration, you'll want to write a full test if you want to mock host stubs.

**The device API comes from `--api`.** The simulator uses the current API for that SKU. A host function that is newer than that API shows up as `Unresolved host function`. A SKU with no published API runs without host function stubs, so every host call fails.

**A failed event does not fail the command.** `simulate` prints the error but its exit status is not a pass/fail signal. To fail a build when behaviour breaks, write a [test](doc:testing).

## When something goes wrong

| Message | Likely cause |
|---------|--------------|
| `Event ... -> error code -1` and an empty trace | The plugin has no handler for that event, or the event name is misspelled |
| `Unresolved host function: name` | The function does not exist in the API for `--api`, or the plugin needs a newer platform |
| `Compilation failed` | The `.mtp` file has errors. They are printed above the message, as they are for `mt-sdk build` |
| `Could not load API manifest for "SKU"` | That SKU has no published API, or the name is misspelled |

If a result contradicts these docs, that may be a runtime bug. See [Reporting Issues](doc:reporting-issues).
