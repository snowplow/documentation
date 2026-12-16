---
title: "Reduce Profiles Store memory"
sidebar_position: 50
sidebar_label: "Reduce Profiles Store memory"
description: "Change the attribute keys, periods, and criteria of your Signals attribute groups so they keep fewer keys in the Profiles Store, without losing the values your application reads."
keywords: ["profiles store", "redis memory", "attribute storage", "ttl", "period", "signals cost"]
date: "2026-12-07"
content_type: how-to
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

The Profiles Store keeps one key per profile for each lifetime attribute, and up to about 15 keys per profile for each windowed attribute. Most of its memory goes to profiles that are seen once and then kept for the full TTL or period. These steps reduce the number of keys your attribute groups keep, starting with the changes that usually have the most effect. For how Signals stores attributes, see [How attributes are stored](/docs/signals/concepts/index.md#how-attributes-are-stored).

## Before you begin

You need:

* The attribute groups you want to change, and the services and applications that read them
* For each attribute, the decision your application makes with it, so you can tell which periods and identifiers it needs

## Steps

Changing an attribute's definition creates a new attribute in the Profiles Store, which starts empty. Make the changes in a new [version](/docs/signals/publish/index.md#publish-a-new-version) of each attribute group.

<Steps>

### Find what uses the most memory

In Console, go to **Signals** > **Overview** and open the **Storage** tab. It shows how much of the Profiles Store's memory Signals data uses, and ranks your attribute groups and agentic contexts by memory. Expand an attribute group with several versions to see how much memory only that version uses, and how much it shares with other versions because their attribute definitions are the same. Under **Worth a look**, the tab points out older versions that are still published beside a newer one, and an attribute that takes far more memory per profile than the others.

![Storage tab in Console: Signals data in Redis split into attribute groups, system data, and overhead; Worth a look naming an older published version and the attribute with the most memory per profile; attribute groups ranked by memory, with one group expanded into its two versions](../../images/storage-usage-tab.png)

Start with the largest attribute groups and the items under **Worth a look**. The figures are estimates from a sample of keys that Signals takes once a day.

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

[Test](/docs/signals/attributes/attribute-groups/index.md#test-attribute-definitions) and [publish](/docs/signals/attributes/attribute-groups/index.md#publish-attribute-groups) each new version, then move everything that uses the old version over to it:

* [Services](/docs/signals/applications/services/index.md) that list the old version.
* [Interventions](/docs/signals/concepts/index.md#interventions) whose payload includes the old version. Interventions whose criteria only read attributes the new version still has move to it on their own.
* Predictive attributes that take the old version as input.

Then unpublish the old version. Signals refuses to unpublish it while a published resource still uses it, and the error names that resource: see [Troubleshooting](/docs/signals/publish/index.md#troubleshooting). Changed attributes start empty, unless you [backfill](/docs/signals/attributes/attribute-groups/index.md#backfill-attributes) them from your warehouse.

The old version's values stay in the Profiles Store until they expire, so memory falls gradually, over the longest TTL or period of the old version. The **Storage** tab shows the fall with each daily estimate. To free the memory without waiting, purge the old version's stored data.

### Purge the old version's stored data

Once you unpublish the old version, nothing reads its values, but they keep using memory and adding to the cost of the Profiles Store until their TTLs and periods run out. Purging deletes the stored values of an unpublished attribute group version straight away, so you stop paying for memory that nothing uses. For stream attribute groups, this step is optional: without it, the old version's memory still falls on its own as its values expire. For warehouse attribute groups, purge if the new version removes fields, because their values might not expire while the new version syncs the same table. See [Remove a field](/docs/signals/attributes/warehouse-config/index.md#remove-a-field).

Signals keeps the values of attributes that a published attribute group version shares with the old one, because their definitions are the same. The deletion runs in the background. A purge reads every key in the Profiles Store, so it takes from seconds on a small store to around half an hour on a very large one. You can leave the page while it runs.

:::warning[Purged values can't be restored]
Purging permanently deletes the stored values. The attribute group version stays, and you can publish it again later: the attributes whose values were purged start empty, and the attributes shared with a published version keep their values.
:::

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

Open the old version of the attribute group, click the `⋮` button, and select **Purge data**. The confirmation dialog shows how many attributes it deletes values for, and names the attributes it keeps. The page shows **Deleting stored data** until the deletion finishes.

![Attribute group page header with the actions menu open on Purge data](../../images/purge-attribute-group-data.png)

</TabItem>
<TabItem value="sdk" label="Python SDK">

Call `purge_attribute_group_data()` with the name and version of the old attribute group version. It returns the attributes whose values it deletes, and those it keeps. To follow the deletion, call `get_attribute_group_data_status()` until its `status` is `none`. These methods need `snowplow-signals` version 0.6.0 or later.

```python
# sp_signals: the client from Connect to Signals
purge = sp_signals.purge_attribute_group_data(name="my_attribute_group", version=1)
print(purge.deleted_attributes, purge.kept_attributes)

status = sp_signals.get_attribute_group_data_status(name="my_attribute_group", version=1)
print(status.status)  # "purging" while the deletion runs, "none" once it's done
```

</TabItem>
</Tabs>

The **Storage** tab shows the freed memory in its next daily estimate.

Purging works only on unpublished versions, and Signals purges one attribute group version at a time: while another purge runs, **Purge data** is unavailable in Console, and `purge_attribute_group_data()` raises a `SignalsAPIError` with status code 409.

### Check that your application still gets the values it needs

[Retrieve attributes](/docs/signals/applications/index.md) for a few known profiles through the updated services, and check that each attribute your application reads has a value.

</Steps>
