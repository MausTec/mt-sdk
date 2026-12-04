---
title: "Events"
description: "on :event do ... end handlers run when the device raises an event; with binds the event's values."
sidebar:
  order: 8
related: [functions, variables, defplugin]
---

Event handlers are where a plugin's logic runs. The device raises an event, such as a connection, a speed change or a periodic tick, and every handler for that event runs. For `driver` type plugins, certain events (such as `:connect`) are scoped to that specific device that the driver was paired with.

```mtp
on :connect do
  log "connected"
end
```

An event name is an **atom**: a colon followed by a name, like `:connect`.

## Receiving values with `with`

Many events carry values. Name them after `with` to use them inside the handler:

```mtp
on :speed_change with speed do
  if speed >= config.threshold do
    log "fast"
  end
end
```

The names are yours to choose, and they are bound to the event's values in order. They behave like [local variables](doc:variables). The Device API reference lists each event and the values it carries, so check it for the right order and types.

## Which events exist

Events belong to the device, not the language. The set available depends on the device and firmware in `@platforms`. The compiler warns when a handler listens for an event the declared platforms do not provide. The available APIs for your plugin will be *only* the overlapping set that satisfies ALL platforms listed. You can not do per-device conditional logic to gate certain device-specific APIs.

Please refer to your device's API and the Built-In API for events you can access. In general, `:tick` is always safe, and should be the main execution loop of your plugin (think of it like `int main() { while (1) { on_tick(); yield(); }}`).

The tick rate is unstable, so use timekeeping APIs to handle time difference and duration calcuations.

## Handler bodies

A handler body is made of statements, like a [`def`](doc:functions): declare locals, assign globals, call functions, branch and loop. Handlers do not return values.

Handlers run one at a time and should finish quickly. Keep long-lived state in [globals](doc:globals) and do a little work per event rather than waiting inside a handler.

## Examples

### A driver reacting to connection and speed

```mtp title="plugin.mtp"
defplugin EventDemo do
  @version      "1.0.0"
  @sdk_version  "~> 1.1.0"
  @type         "ble_driver"
  @platforms    ["eom3k >= 2.0.2"]
  @permissions  ["ble:write"]

  match do
    ble_name_prefix "LVS-"
  end

  on :connect do
    log "connected"
    ble_write "Battery;"
  end

  on :disconnect do
    log "disconnected"
  end

  on :speed_change with speed do
    speed |> to_string() |> concat("Vibrate:", $_, ";") |> ble_write()
  end
end
```
