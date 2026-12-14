---
title: "Formula attributes reference"
sidebar_position: 15
sidebar_label: "Formula reference"
description: "Reference for Signals formula attributes: fields, formula syntax, which attributes a formula can use, result types, fallback values, and limits."
keywords: ["formula attributes", "formula syntax", "formula result type", "fallback value", "FormulaAttribute"]
date: "2026-12-04"
content_type: reference
---

This page lists what a formula attribute can contain and how Signals calculates it. To add a formula attribute step by step, see [Add formula attributes](/docs/signals/attributes/attribute-groups/index.md#add-formula-attributes).

A formula attribute belongs to one attribute group, and uses the attributes or fields of that group.

## Formula attribute fields

Each formula attribute has these fields. In the Python SDK, they're the arguments of `FormulaAttribute`.

| Field           | Description                                                                                                                                          | Type                      | Required? |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | --------- |
| `name`          | The name of the formula attribute. Up to 128 letters, numbers, and underscores, unique among the group's attributes, fields, and formula attributes | `string`                  | ✅         |
| `expression`    | The formula                                                                                                                                          | `string`                  | ✅         |
| `default_value` | The fallback value. See [Missing values and fallback values](#missing-values-and-fallback-values)                                                                                          | `int`, `float`, or `bool` | ❌         |
| `description`   | A description of the formula attribute                                                                                                               | `string`                  | ❌         |

## Formula syntax

A formula combines the group's attributes with operators, functions, and values. Signals works out the result type from what the formula contains.

### Operators and values

A formula can contain these parts:

| Part        | What you can use                                                                              |
| ----------- | --------------------------------------------------------------------------------------------- |
| Arithmetic  | `+`, `-`, `*`, `/`, a leading `-` for negative values, and parentheses |
| Functions   | `MIN(a, b, ...)` and `MAX(a, b, ...)` with two or more arguments, and `ABS(a)`               |
| Comparisons | `=`, `!=` (or `<>`), `<`, `<=`, `>`, and `>=`                                                 |
| Logic       | `AND`, `OR`, and `NOT`                                                                        |
| Numbers     | Whole numbers such as `3`, and decimals such as `0.5`                                         |
| True/false  | `true` and `false`                                                                            |
| Text        | Text in single quotes, such as `'gold'`, compared with `=` or `!=`. The comparison is case-sensitive. Write a single quote inside text as two: `'it''s'` |

Operators apply in this order: `*` and `/`, then `+` and `-`, then comparisons, then `NOT`, `AND`, and `OR`. Use parentheses to change the order, or to compare the result of a comparison: `(purchases > 0) = is_member`.

Attribute names are case-sensitive. If an attribute's name starts with a number, or is a reserved word such as `interval` or `select`, put it in double quotes: `"7d_views" / 7`.

### Inputs

A formula can use attributes with these aggregations:

* Numbers: `counter`, `sum`, `min`, `max`, `mean`, `first`, `last`, `most_frequent`, `least_frequent`, `approx_count_distinct`, `time_since_first`, and `time_since_last`
* True/false and text: `first`, `last`, `most_frequent`, and `least_frequent`

In a warehouse attribute group, a formula can use any field whose type is a number, `bool`, or `string`.

A `time_since_first` or `time_since_last` attribute is in its own `time_unit`, so `minutes_since_last_view > 30` means 30 minutes when the attribute's unit is minutes.

### Result type

Signals works out the result type from the formula:

* True/false (`bool`): the formula is a comparison, a logic expression, or a true/false attribute
* Whole number (`int64`): every attribute and number in the formula is a whole number, and the formula uses only `+`, `-`, `*`, `MIN`, `MAX`, and `ABS`
* Decimal (`double`): the formula divides, or uses a decimal number or an attribute with decimal values, such as a `mean`, `time_since_first`, or `time_since_last` attribute

## Missing values and fallback values

The fallback value is returned when the formula has no result, for example when it divides by zero or when none of its attributes has a value for the user. Without a fallback value, the formula attribute is `null`. The fallback value must match the result type: a whole number for a whole-number formula, any number for a decimal formula, and `true` or `false` for a true/false formula.

When at least one of the formula's attributes has a value, Signals handles each attribute with no value like this:

| Attribute with no value                                  | What happens                                                    |
| -------------------------------------------------------- | --------------------------------------------------------------- |
| A `counter`, `sum`, or `approx_count_distinct` attribute | It counts as `0`                                                |
| An argument of `MIN` or `MAX`                            | It's left out                                                   |
| Any other attribute in arithmetic | That arithmetic has no result. When it's the whole formula, the fallback value is returned |
| Either side of a comparison                              | The comparison is `false`, whatever the operator                |
| A true/false attribute in `AND`, `OR`, or `NOT` | It counts as `false` |

A true/false formula has a result whenever at least one of its attributes has a value, so its fallback value is returned only when none of them has.

## Limits

These limits apply to formula attributes:

* Up to 10 formula attributes in each attribute group
* Up to 250 characters in each formula
* Up to 10 different attributes in each formula

## Example

This attribute group has two attributes, `purchases` and `page_views`, both `counter` attributes, and one formula attribute, `conversion_rate`, with the formula `purchases / page_views` and a fallback value of `0`. The formula divides, so its result type is `double`.

| User | `purchases` | `page_views` | `conversion_rate` | Why                                                                                    |
| ---- | ----------- | ------------ | ----------------- | -------------------------------------------------------------------------------------- |
| A    | `2`         | `40`         | `0.05`            | Two divided by 40                                                                      |
| B    | No value    | `40`         | `0`               | `purchases` counts as `0`, so the result is zero divided by 40                         |
| C    | `1`         | No value     | `0`               | `page_views` counts as `0`, so the formula divides by zero and the fallback value is returned |
| D    | No value    | No value     | `0`               | None of the formula's attributes has a value, so the fallback value is returned         |
