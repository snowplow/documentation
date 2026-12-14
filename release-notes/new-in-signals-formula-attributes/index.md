---
title: "New in Signals: formula attributes"
description: "Calculate a ratio, a difference, or a true/false check from the other attributes in an attribute group, worked out each time the group is read."
keywords: ["signals", "formula attributes", "derived attributes", "ratios", "attribute groups"]
date: "2026-12-14"
category:
  - "Product news"
components:
  - "Signals"
  - "AI tools"
---
Many of the values an application acts on aren't counts of events. They're relationships between counts: the share of carts a user abandons, the clicks a session gets per page view, or whether someone has added to cart but never bought. Signals could calculate the counts, but combining them was left to your application. Every service that read the attribute group repeated the same arithmetic, and had to change in step whenever the definition did.

A formula attribute moves that calculation into the attribute group. You write a formula over the group's other attributes, and Signals works out the value each time the group is read, from the values those attributes have at that moment. Your application gets it with the group's other attributes, under its own name.

## What a formula can contain

Formulas combine the group's attributes with arithmetic, the functions `MIN`, `MAX`, and `ABS`, comparisons, and `AND`, `OR`, and `NOT`. They can compare against numbers, `true` and `false`, and text in single quotes. For example:

* `carts_abandoned / carts_created` for a cart abandonment rate
* `MAX(carts_created - purchases, 0)` for open carts, never below zero
* `carts_abandoned > 0 AND purchases = 0` to flag users who abandon carts and haven't bought
* `plan = 'gold'` to check a text attribute

Signals works out the result type from the formula. A comparison or logic expression gives true or false, a formula that only adds, subtracts, or multiplies whole numbers gives a whole number, and anything that divides gives a decimal.

A formula can use attributes with numeric aggregations such as `counter`, `sum`, `mean`, `time_since_last`, and `approx_count_distinct`, and true/false or text attributes from `first`, `last`, `most_frequent`, and `least_frequent`. In a warehouse attribute group, it can use any number, `bool`, or `string` field.

## Missing values

A formula sometimes has no result, for example when it divides by zero, or when none of its attributes has a value yet for that user. You can set a fallback value to return instead, so your application gets a `0` rather than a `null` for a user who hasn't viewed a page yet.

Formula attributes are worked out when the group is read, from attributes Signals already holds. A new or changed formula has a value for every user as soon as you publish the group, without waiting for new events.

## Getting started

Formula attributes are available in Console and in the Python SDK, in every type of attribute group. Upgrade to `snowplow-signals` version 0.5.0 or later to use them from the SDK.

In Console, open an attribute group and click **Add formula attribute** in the **Formula attributes** section. Console checks the formula as you type and shows its result type. In the SDK, add `FormulaAttribute` objects to the group's `formula_attributes`. You can also ask the [Snowplow Assistant](/docs/ai/console-agent/) to add a formula attribute to a group.

To add your first one, see [Add formula attributes](/docs/signals/attributes/attribute-groups/#add-formula-attributes). The [formula attributes reference](/docs/signals/attributes/attributes/formula-reference/) lists every operator and function, the result type rules, how each kind of formula handles missing values, and the limits of 10 formula attributes per group and 10 attributes per formula.
