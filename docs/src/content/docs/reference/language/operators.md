---
title: "Operators"
description: "Arithmetic, comparison, logic and string-join operators, with their precedence."
sidebar:
  order: 6
related: [control-flow, pipes, types]
---

Operators work on values and bind in the order below, from loosest to tightest. Operators in the same row group left to right, and parentheses override everything.

| Precedence | Operators | Meaning |
|-----------:|-----------|---------|
| 1 (loosest) | `or` | Logical or |
| 2 | `and` | Logical and |
| 3 | `==` `!=` `<` `<=` `>` `>=` | Comparison |
| 4 | `<>` | String concatenation |
| 5 | `+` `-` | Addition, subtraction |
| 6 (tightest) | `*` `/` | Multiplication, division |

Two prefix operators bind tighter than all of the above: `not` for logic and `-` for negation.

```mtp
if speed >= config.threshold and not $locked do
  log "alert"
end

int scaled = speed * config.max_level / 255
```

## Assignment operators

| Operator | Meaning |
|----------|---------|
| `=` | Assign |
| `+=` `-=` `*=` `/=` | Update in place: `count += 1` means `count = count + 1` |

## The pipe operator

`|>` passes a result into the next call. It is covered in [Pipes](doc:pipes).

## Conditions

Anywhere a condition is expected (`if`, `unless`, `while`, `until`), you can use a comparison, a `bool` value such as `config.enabled`, or a combination built with `and`, `or` and `not`.

## Examples

### Combining operators

```mtp title="plugin.mtp"
defplugin OperatorDemo do
  @version      "1.0.0"
  @sdk_version  "~> 1.1.0"
  @type         "feature"
  @platforms    ["eom3k ~> 2.1.0"]
  @permissions  []

  config do
    bool enabled = true
    int threshold = 100
    int max_level = 20
  end

  globals do
    bool locked = false
  end

  on :speed_change with speed do
    int scaled
    scaled = speed * config.max_level / 255
    if config.enabled and speed >= config.threshold and not $locked do
      log "scaled: " <> to_string(scaled)
    end
  end
end
```
