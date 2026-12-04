---
title: "Testing"
description: "Write .test.mtp files with deftest to mock host functions, emit events and assert on the results."
sidebar:
  order: 11
related: [events, functions, getting-started]
---

Tests live in `.test.mtp` files next to your plugin, usually in a `tests/` folder. A test file declares which plugin it exercises, mocks the host functions the plugin calls, then emits events and checks what happened. Run them with:

```bash
mt-sdk test
```

`mt-sdk test` finds every `.test.mtp` file in the project, including all members of a workspace.

## Structure

```mtp-test
deftest for SpeedAlert do
  mock log = (string msg) -> 0

  describe "speed_change" do
    test "warns at or above the threshold" do
      emit :speed_change with 250
      expect log called with "Slow down!"
    end

    test "stays quiet below the threshold" do
      emit :speed_change with 10
      expect log not called
    end
  end
end
```

- `deftest for Name do` names the plugin under test, using its `defplugin` name.
- `mock` replaces a host function with a stand-in, written like an `fn`: parameters, `->`, and the value it returns. Tests run without a device, so mock the host functions your plugin calls.
- `describe` groups related tests, and `test` is one scenario. Both take a description string.

## Driving the plugin

| Statement | Effect |
|-----------|--------|
| `emit :event` | Raise an event with no values |
| `emit :event with 128` | Raise an event with values, in the event's order |
| `call fn_name(args)` | Call one of the plugin's functions directly |
| `$name = value` | Set a plugin global before the next step, to start from a known state |

After an `emit` or `call`, the name `result` holds the value it produced. Reading `result` before either has run is an error.

## Checking results

`assert` checks a condition, and `expect` checks how a mocked function was used:

| Statement | Passes when |
|-----------|-------------|
| `assert result == 42` | The condition is true |
| `expect log called` | The mock was called at least once |
| `expect log not called` | The mock was never called |
| `expect log called with "text"` | It was called at least once with exactly those arguments |
| `expect log called 2 times` | It was called exactly that many times |
| `expect log called >= 2 times` | The count satisfies the comparison (`==` `!=` `>=` `>` `<=` `<`) |

## Overriding config

A `config do ... end` block inside a test replaces the plugin's defaults for that test only:

```mtp-test
test "respects a lower threshold" do
  config do
    int threshold = 5
  end

  emit :speed_change with 10
  expect log called with "Slow down!"
end
```

## Shared setup

Put `mock` declarations and `config` overrides at the top of the `deftest` block, or inside a `describe`, to apply them to every test there. A `setup do ... end` block runs its steps before each test. Redeclaring a `mock` partway through a test changes it from that point on.

## Testing functions

```mtp-test
test "scales 255 to max_level" do
  call map_speed(255)
  assert result == 20
end
```

Tests that read a mocked BLE write, such as `expect ble_write called with "Vibrate:10;"`, are the most useful way to test a driver: they show exactly what would reach the hardware.

## Examples

### Testing a driver

```mtp-test title="plugin.test.mtp"
deftest for LovenseDriver do
  mock ble_write = (string data) -> 0

  describe "speed_change" do
    test "sends a vibrate command scaled to max_level" do
      emit :speed_change with 255
      expect ble_write called with "Vibrate:20;"
    end
  end
end
```
