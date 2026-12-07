---
title: "Formula attributes reference"
sidebar_position: 10
sidebar_label: "Formula reference"
description: "Reference for Signals formula attributes: fields, formula syntax, which attributes a formula can use, result types, fallback values, and limits."
keywords: ["formula attributes", "formula syntax", "formula result type", "fallback value", "FormulaAttribute"]
date: "2026-12-04"
content_type: reference
---

This page lists what a formula attribute can contain and how Signals calculates it. To add a formula attribute step by step, see [Define formula attributes](/docs/signals/attributes/formula-attributes/index.md).

## Parameters

A formula attribute belongs to one attribute group, and uses the attributes or fields of that group.

### Formula attribute fields

Each formula attribute has these fields. In the Python SDK, they're the arguments of `FormulaAttribute`.

| Field           | Description                                                                                                                                          | Type                      | Required? |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | --------- |
| `name`          | The name of the formula attribute. Up to 128 letters, numbers, and underscores, unique among the group's attributes, fields, and formula attributes | `string`                  | ✅         |
| `expression`    | The formula                                                                                                                                          | `string`                  | ✅         |
| `default_value` | The fallback value. See [Fallback values](#fallback-values)                                                                                          | `int`, `float`, or `bool` | ❌         |
| `description`   | A description of the formula attribute                                                                                                               | `string`                  | ❌         |

### Formula syntax

A formula can contain these parts:

| Part        | What you can use                                                                              |
| ----------- | --------------------------------------------------------------------------------------------- |
| Arithmetic  | `+`, `-`, `*`, `/`, and parentheses                                                           |
| Functions   | `MIN(a, b, ...)` and `MAX(a, b, ...)` with two or more arguments, and `ABS(a)`               |
| Comparisons | `=`, `!=` (or `<>`), `<`, `<=`, `>`, and `>=`                                                 |
| Logic       | `AND`, `OR`, and `NOT`                                                                        |
| Numbers     | Whole numbers such as `3`, and decimals such as `0.5`                                         |
| True/false  | `TRUE` and `FALSE`                                                                            |
| Text        | Text in single quotes, such as `'gold'`, compared with `=` or `!=`. The comparison is case-sensitive. Write a single quote inside text as two: `'it''s'` |

Attribute names are case-sensitive. If an attribute's name starts with a number, or is a reserved word such as `interval` or `select`, put it in double quotes: `"7d_views" / 7`.

### Inputs

A formula can use attributes with these aggregations:

* Numbers: `counter`, `sum`, `min`, `max`, `mean`, `first`, `last`, `most_frequent`, `least_frequent`, `approx_count_distinct`, `time_since_first`, and `time_since_last`
* True/false and text: `first`, `last`, `most_frequent`, and `least_frequent`

In a warehouse attribute group, a formula can use any field whose type is a number, `bool`, or `string`.

A `time_since_first` or `time_since_last` attribute is in its own `time_unit`, so `minutes_since_last_view > 30` means 30 minutes when the attribute's unit is minutes.

### Result type

Signals works out the result type from the formula:

* **True/false** (`bool`): the formula is a comparison, a logic expression, or a true/false attribute
* **Whole number** (`int64`): every attribute and number the formula uses is a whole number, and the formula doesn't divide
* **Decimal** (`double`): anything else, for example a formula that uses `/`, a decimal, or a `mean` attribute

### Fallback values

A fallback value is returned when the formula has no result: for example when it divides by zero, or for a user with no value yet for any of the formula's attributes. Without a fallback value, the formula attribute has no value in those cases.

A `counter`, `sum`, or `approx_count_distinct` attribute with no value counts as `0`, and `MIN` and `MAX` use the arguments that have values.

The fallback value matches the result type: a whole number such as `0` for a whole-number formula, any number for a decimal formula, and `true` or `false` for a true/false formula.

### Limits

These limits apply to formula attributes:

* Up to 10 formula attributes in each attribute group
* Up to 250 characters in each formula
* Up to 10 different attributes in each formula

## Example

This attribute group has two attributes, `purchases` and `page_views`, both `counter` attributes, and one formula attribute, `conversion_rate`, with the formula `purchases / page_views` and a fallback value of `0`. The formula divides, so its result type is `double`.

| User | `purchases` | `page_views` | `conversion_rate` | Why                                                           |
| ---- | ----------- | ------------ | ----------------- | ------------------------------------------------------------- |
| A    | `2`         | `40`         | `0.05`            | Two divided by 40                                             |
| B    | `1`         | No value     | `0`               | `page_views` counts as `0`, so the fallback value is returned |
| C    | No value    | No value     | `0`               | The user has no value for any of the formula's attributes, so the fallback value is returned |

## Errors

Signals checks each formula when you publish the attribute group, and returns a message for each problem that says what to change. Console shows the same messages under the formula as you type.
