---
title: "Reduce Profiles Store memory"
sidebar_position: 50
sidebar_label: "Reduce Profiles Store memory"
description: "Change the attribute keys, periods, and criteria of your Signals attribute groups so they keep fewer keys in the Profiles Store, without losing the values your application reads."
keywords: ["profiles store", "redis memory", "attribute storage", "ttl", "period", "signals cost"]
date: "2026-12-07"
content_type: how-to
---

The Profiles Store keeps one key per profile for each lifetime attribute, and up to about 15 keys per profile for each windowed attribute. Most of its memory goes to profiles that are seen once and then kept for the full TTL or period. These steps reduce the number of keys your attribute groups keep, starting with the changes that usually have the most effect. For how Signals stores attributes, see [How attributes are stored](/docs/signals/concepts/index.md#how-attributes-are-stored).

## Before you begin

You need:

* The attribute groups you want to change, and the services and applications that read them
* For each attribute, the decision your application makes with it, so you can tell which periods and identifiers it needs

## Steps

Changing an attribute's definition creates a new attribute in the Profiles Store, which starts empty. Make the changes in a new [version](/docs/signals/publish/index.md#publish-a-new-version) of each attribute group.

<Steps>

### Calculate each attribute on one attribute key

Each attribute key stores its own copy of an attribute, and an event updates every copy whose identifier it carries. Calculating the same attributes on `domain_userid`, on your own user ID, and on `snowplow_id` stores them three times.

If you use [identity resolution](/docs/signals/attributes/identity-resolution/index.md), keep the group keyed on `snowplow_id` and read it by `domain_userid` as a lookup identifier. Remove the separate groups for each device or app.

### Shorten long periods

A 90-day window keeps a one-off visitor's data about 13 times longer than a 7-day window. For each long [period](/docs/signals/attributes/attributes/index.md#set-the-period), check whether it changes what your application does compared to a shorter one, and shorten it if not. If your application only needs to know whether something happened recently, use a lifetime `time_since_last` attribute instead of a windowed counter.

### Limit the windows over the same property

Each window over a property stores its own set of time buckets. Counting the same property over 7, 14, 28, and 90 days stores four sets for every active profile. Keep the windows your application reads: two, such as 7 and 30 days, often support the same decisions.

### Filter out events and apps you don't use

Add [criteria](/docs/signals/attributes/attributes/index.md#filter-with-criteria) so that attributes only update for the events and apps your application uses. Every identifier that matches an attribute creates a profile, so bots, test apps, and other brands sharing the pipeline add keys you never read.

### Set TTLs on lifetime attributes

Set the TTL of each lifetime attribute to how long your application uses the value after the profile's last event. The default for stream attribute groups is 7 days. See [Set attribute lifetimes](/docs/signals/attributes/attribute-groups/index.md#set-attribute-lifetimes-and-other-options) for guidance by attribute key.

### Publish the new versions

[Test](/docs/signals/attributes/attribute-groups/index.md#test-attribute-definitions) and [publish](/docs/signals/attributes/attribute-groups/index.md#publish-attribute-groups) each new version, update your [services](/docs/signals/applications/services/index.md) to use it, then unpublish the old version. Changed attributes start empty, unless you [backfill](/docs/signals/attributes/attribute-groups/index.md#backfill-attributes) them from your warehouse.

The old version's values stay in the Profiles Store until they expire, so memory falls gradually, over the longest TTL or period of the old version.

### Check that your application still gets the values it needs

[Retrieve attributes](/docs/signals/applications/index.md) for a few known profiles through the updated services, and check that each attribute your application reads has a value.

</Steps>
