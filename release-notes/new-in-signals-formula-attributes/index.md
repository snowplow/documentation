---
title: "New in Signals: formula attributes"
description: "Calculate a ratio, a difference, or a true/false check from the other attributes in an attribute group, worked out each time the group is read."
sidebar_label: "Signals formula attributes"
keywords: ["formula attributes", "derived attributes", "calculated attributes", "ratios", "attribute groups", "Signals"]
date: "2026-12-14"
category:
  - "Product news"
components:
  - "Signals"
  - "AI tools"
---
Signals calculates counts and totals for your users in real time: carts created, purchases, page views, clicks. Many of the values your application acts on are relationships between those counts, such as the share of carts a user abandons or the clicks per page view in a session. Until now, your application worked those out itself, and every service that read the attribute group repeated the same arithmetic.

Formula attributes move that calculation into the attribute group. You write a formula over the group's other attributes, such as `carts_abandoned / carts_created`, and Signals works out the value each time the group is read, from the values those attributes have at that moment. Your application gets it with the group's other attributes, under its own name.

## Key benefits

**One definition.** The formula is published and versioned with its attribute group, so every application that reads the group gets the same value, and a change to the formula reaches all of them at once.

**Available straight away.** A formula is worked out from attributes Signals already holds, so a new or changed formula has a value for every user as soon as you publish the group, without waiting for new events.

**Ratios, differences, and checks.** Formulas combine attributes with arithmetic, the functions `MIN`, `MAX`, and `ABS`, comparisons, and `AND`, `OR`, and `NOT`. Signals works out whether the result is a whole number, a decimal, or true or false.

**Missing values handled.** When a formula has no result, for example when it divides by zero or a user has no data yet, Signals returns the fallback value you set, so your application gets a `0` rather than a `null`.

## Example use cases

**Cart abandonment rate.** `carts_abandoned / carts_created` gives the share of carts a user leaves, to decide who gets a reminder.

**Open carts.** `MAX(carts_created - purchases, 0)` counts carts not yet bought, never below zero.

**Intent flags.** `carts_abandoned > 0 AND purchases = 0` marks users who add to cart but haven't bought, ready for a first-purchase offer.

**Plan checks.** `plan = 'gold'` turns a text attribute into a true/false value your application can branch on.

## How to use formula attributes

Define formula attributes in Console, with the Signals Python SDK version 0.5.0 or later, or by asking the [Snowplow Assistant](/docs/ai/console-agent/). They work in every type of attribute group, and your application retrieves them like any other attribute.

See [Add formula attributes](/docs/signals/attributes/attribute-groups/#add-formula-attributes) to add one, and the [formula attributes reference](/docs/signals/attributes/attributes/formula-reference/) for every operator and function, the result type rules, and the limits.
