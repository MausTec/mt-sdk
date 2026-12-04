---
title: "Getting Started"
description: "Install the SDK, scaffold a plugin, then simulate, test and build it."
sidebar:
  order: 0
related: [overview, testing, defplugin]
---

This guide takes you from nothing to a working plugin for the Edge-o-Matic 3000: install the SDK, scaffold a project, write a small plugin, and run it, test it and build it, all without a device.

**Before you begin:** You need **Node.js 20 or later**. Everything else, including the device runtime used to simulate your plugin, ships with the SDK.

## 1. Install the SDK

```bash
npm install -g @maustec/mt-sdk
```

This installs the `mt-sdk` command. If you use VS Code, also install the **Maus-Tec Plugin Syntax** extension from the Marketplace for syntax highlighting and live error checking in `.mtp` files.

## 2. Scaffold a project

```bash
mt-sdk init my-plugin
```

`init` asks a few questions: the plugin type, the target platform and an author. To skip the prompts, pass them as flags:

```bash
mt-sdk init my-plugin --type plugin --display-name "My Plugin" --plugin-type feature --platforms eom3k --author "Your Name" -y
```

It creates a folder with two or more files (depending on which overlays were enabled):

```
my-plugin/
  plugin.mtp               # your plugin
  tests/smoke.test.mtp     # a starter test
```

## 3. Write the plugin

Open `plugin.mtp`. The scaffold logs when a device connects or disconnects (this is for bluetooth driver plugins, for feature type plugins, this will do nothing). If you'd like to participate in our fun and exciting hello world training program, please make the following change, which will add a warning when your speed gets too high:

```mtp
defplugin MyPlugin do
  @display_name "My Plugin"
  @version      "0.1.0"
  @sdk_version  "~> 1.1.0"
  @type         "feature"
  @author       "Your Name"
  @license      "MIT"
  @platforms    ["eom3k ~> 2.1.0"]
  @permissions  []

  config do
    # Speed that triggers the alert
    int threshold = 200, min: 0, max: 255
  end

  on :connect do
    log "my-plugin: connected"
  end

  on :disconnect do
    log "my-plugin: disconnected"
  end

  on :speed_change with speed do
    if speed >= config.threshold do
      log "Slow down!"
    end
  end
end
```

What each part does:

- `defplugin MyPlugin do ... end` wraps the whole plugin. The `@` lines are metadata, including the `@platforms` the plugin supports.
- `config` declares a setting called `threshold`. The comment above it is the label users see. This will show up in the user interface on the device, and be persisted across reboots (if they have an SD card in, which they should, because the plugin lives there.)
- `on :speed_change with speed do` runs whenever the device's speed changes, and `speed` holds the new value.
- `log` writes a message to the USB serial console. It needs no permission.

The [language reference](doc:overview) explains each of these in detail.

## 4. Simulate an event

Fire an event at your plugin and see what it does. The simulator runs the same runtime as the device, with every host call recorded instead of reaching hardware:

```bash
cd my-plugin
mt-sdk simulate --event speed_change --arg 250
```

```
==> Loaded plugin: My Plugin [feature]
==> Firing event: speed_change(250)
==> Event speed_change -> OK (acc=0)

==> Execution trace:
...
[     0ms] P0 COND  if -> true
[     0ms] P0 >     log
[     0ms] P0 CALL  log("Slow down!")
...
```

The trace shows the condition was true and `log` was called with your message. Try `--arg 10` to see the plugin stay quiet, or add `--no-trace` to hide the trace.

## 5. Write a test

Simulating is good for exploring. Tests keep the behaviour from breaking later. Create `tests/speed.test.mtp`:

```mtp-test
deftest for MyPlugin do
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

Then run every test in the project:

```bash
mt-sdk test
```

```
  PASS  tests/smoke.test.mtp (1) 1 passed
  PASS  tests/speed.test.mtp (2) 2 passed

  PASS  3 tests passed
```

The `mock` line stands in for the device's `log` function. See [Testing](doc:testing) for the full test language.

## 6. Build

```bash
mt-sdk build
```

This compiles `plugin.mtp` to `plugin.json`, the file the device actually loads. The build also reports problems: a call to a function that does not exist on your target platform, a permission you used but did not declare, and so on.

`plugin.json` is a build artifact, so keep `plugin.mtp` in version control and leave the JSON out. The default .gitignore overlay will handle this for you.

## 7. Package and install

```bash
mt-sdk package
```

This writes `dist/packages/my-plugin-0.1.0.zip` and a SHA-256 checksum. To install the plugin on a device, unzip the archive into the `plugins/` folder of the device's SD card.

## Where to next

- The [language reference](doc:overview) covers every part of MTP.
- The Device API reference lists the host functions and events available on each device and firmware version.
- The packaging and releases guide shows how to build and publish many plugins from CI.
- The [eom-plugins repository](https://github.com/maustec/eom-plugins) has real plugins with tests, which are a good place to find a starting point close to what you want to build.
 