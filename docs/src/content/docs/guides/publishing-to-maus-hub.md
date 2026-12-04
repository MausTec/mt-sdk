---
title: "Publishing to Maus-Hub"
description: "Maus-Hub publishing is coming soon. What you can do today, and how to get a plugin ready for it."
sidebar:
  order: 5
related: [packaging-and-releases, defplugin, reporting-issues]
---

:::caution[Coming soon]
Publishing plugins to Maus-Hub is not open yet, and `mt-sdk release` does not exist yet. This page describes what is ready today and how to prepare. It will be updated when publishing opens.
:::

Maus-Hub is where plugins will be listed and installed from. Until publishing opens, there are two ways to share a plugin.

## What you can do today

1. **Package it.** `mt-sdk package` produces a `<name>-<version>.zip` and a SHA-256 checksum. This is the same archive Maus-Hub publishing will use. See [Packaging and Releases](doc:packaging-and-releases).
2. **Release it on GitHub.** The `github-ci-release` overlay from `mt-sdk init` sets up a workflow that packages your plugins and attaches them to a GitHub release when you push a tag.
3. **Install it by hand.** Anyone can unzip the archive into the `plugins/` folder on a device's SD card.

## Get ready now

A Hub listing is built from the metadata in your plugin. Make sure these `@` attributes are filled in:

| Attribute | Shown as | 
|-----------|----------|
| `@display_name` | The listing's title |
| `@description` | A short summary |
| `@version` | The release version, in `1.2.3` form |
| `@author` | Who made it |
| `@license` | Its licence, such as `"MIT"` |
| `@repository` | Where the source lives |
| `@sdk_version` | The SDK version it was built with |

The plugin's name, which becomes its identifier on the Hub, comes from the name after `defplugin`: `LovenseDriver` becomes `lovense-driver`. Pick it carefully, since it must stay the same across versions.

`mt-sdk build` warns when a Hub field is missing, so run it before you release. All of these attributes are covered in [Plugin Structure and Metadata](doc:defplugin).

## Habits that will make publishing easier

- **Declare only the permissions you use.** The compiler already reports permissions you declare but never use, and ones you use but did not declare.
- **Target real platforms.** List the devices and firmware versions you tested in `@platforms`.
- **Keep tests with the plugin.** `mt-sdk test` should pass before every release.
- **Use version numbers that mean something.** Bump `@version` for every release and tag releases to match. `mt-sdk package --expect-version` fails when the version is not what you expected.
- **Keep your source public.** The `repository` field is part of the Hub metadata, so people will look for it.

## Requirements and policies

Publishing will come with its own developer requirements, which will be linked here before submissions open. Nothing on this page replaces them.

## Questions and requests

If something you need for publishing is missing, tell us. See [Reporting Issues](doc:reporting-issues).
