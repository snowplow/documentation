---
title: "Plan attribute storage in the Profiles Store"
sidebar_position: 15
sidebar_label: "Plan attribute storage"
description: "Learn how Signals stores stream attribute values in the Profiles Store, how long each attribute keeps its data, and how periods, TTLs, aggregations, and attribute keys affect how much memory your attribute groups need."
keywords: ["profiles store", "attribute storage", "ttl", "period", "time window", "lifetime attributes", "redis memory", "signals cost"]
date: "2026-12-01"
content_type: concept
---

Signals keeps the values of stream attributes in the Profiles Store, a Redis database in your Signals deployment. How much memory the Profiles Store needs depends on choices you make when you define [attribute groups](/docs/signals/attributes/attribute-groups/index.md): the attribute key, the period and TTL of each attribute, its aggregation, and which events it matches.

Read this page before you publish attribute groups that run on high-traffic sites or apps, or when the Profiles Store uses more memory than you expect. It explains how Signals stores an attribute, how long the data stays, and which design choices reduce storage without changing what your application can read.

## How Signals stores stream attributes

Signals stores each stream attribute separately for every profile. A profile is one value of the attribute key, such as one `domain_userid` or one `snowplow_id`. Each stored piece is a Redis key, and the number of keys predicts memory better than the size of the values: for small values, the key name and Redis's own bookkeeping take more space than the value itself.

![Diagram: one page view for domain_userid d123 matches three attributes. A lifetime counter stores one key. A 7-day category count stores up to 15 keys, one per 12-hour bucket. A 90-day unique list stores up to 14 keys, one per 7-day bucket. A read combines the buckets inside the window.](../../images/attribute-storage-keys.svg)

How many keys an attribute uses depends on its [period](/docs/signals/attributes/attributes/index.md#set-the-period):

1. A lifetime attribute, one with no period, stores one key per profile.
2. An attribute with a period splits the window into time buckets and stores each bucket as a separate key. An event updates the bucket it falls in.
3. When your application reads the attribute, Signals combines the buckets that fall inside the window. The oldest bucket can start before the window, so a window can include up to one extra bucket of older events.

Signals chooses the bucket size from the period. A profile that's active throughout the window keeps one key for every bucket:

| Period | Bucket size | Keys for a profile active throughout the window |
| --- | --- | --- |
| Up to 1 hour | 5 minutes or less | Up to 13 |
| Up to 1 day | Up to 2 hours | Up to 13 |
| Up to 7 days | 12 hours | Up to 15 |
| Up to 14 days | 1 day | Up to 15 |
| Up to 30 days | 2 days | Up to 16 |
| Up to 60 days | 5 days | Up to 13 |
| Up to 90 days | 7 days | Up to 14 |
| Up to 180 days | 14 days | Up to 14 |
| Up to 365 days | 30 days | Up to 14 |

Each attribute stores its data separately for each attribute key. Two attribute groups that calculate the same attributes on different attribute keys store them twice, and every event that carries both identifiers updates both copies.

Signals stores identical attribute definitions once, even when they appear in several attribute groups or versions, as long as they use the same attribute key. Two definitions are identical when the aggregation, type, property, events, criteria, period, and TTL all match. The attribute name and description don't count.

## Decide how long attribute data stays

Every key expires after a set time without updates, and each update resets the timer. How long that time is depends on the period:

* A lifetime attribute keeps its key for its TTL. If the attribute doesn't set a TTL, it uses the attribute group's TTL, which defaults to 7 days for stream attribute groups
* An attribute with a period keeps each bucket for the period plus one bucket. A bucket of a 90-day attribute stays for 97 days. The TTL setting has no effect on attributes with a period

![Bar chart of how long a visitor's data stays after their last event: lifetime with the default 7-day TTL, 7 days; 7-day window, 7.5 days; lifetime with a 30-day TTL, 30 days; 30-day window, 32 days; lifetime with a 90-day TTL, 90 days; 90-day window, 97 days.](../../images/attribute-storage-lifetimes.svg)

The chart shows how long a visitor's data stays after their last event:

* Lifetime attribute with the default 7-day TTL: 7 days
* 7-day window: 7.5 days
* Lifetime attribute with a 30-day TTL: 30 days
* 30-day window: 32 days
* Lifetime attribute with a 90-day TTL: 90 days
* 90-day window: 97 days

A profile that keeps returning stays in the Profiles Store for as long as it's active. A visitor who views one page and never returns keeps one key per matching attribute for the full time in the list. On many websites, these one-off visitors are most of the profiles, so the longest-lived attribute in a group decides most of its memory.

Memory grows after you publish an attribute group until the first keys start to expire, then levels off. For a group with a 90-day window, expect memory to grow for about three months.

### Choose between a lifetime attribute and a window

A lifetime attribute and a windowed attribute answer different questions, and they cost different amounts:

| | Lifetime attribute | Attribute with a period |
| --- | --- | --- |
| Value | Everything since the profile was first seen, while it stays active | Only events inside the window, give or take one bucket |
| Keys per active profile | One | Up to 16 |
| How long an inactive profile's data stays | The TTL | The period plus one bucket |
| Use it for | Totals, first and last values, time since an event | Recent behavior, trends, interests that change |

A counter with a long TTL and a counter with a long window can look alike, but the lifetime counter keeps adding up for as long as the profile returns, while the windowed counter drops old events. If your decision only needs to know whether something happened recently, `time_since_last` with a lifetime TTL uses one key, where a 30-day counter uses up to 16.

### Set TTLs to match how long you act on a value

Choose a TTL based on how long your application uses the value after the profile's last event:

* Attributes keyed on `domain_sessionid`: a session ends after a period of inactivity, so a TTL of a few hours is usually enough
* Attributes for returning visitors, keyed on `domain_userid` or `snowplow_id`: match the TTL to how far back you personalize. If you only personalize for people who visited in the last 30 days, a 30-day TTL drops everyone else
* `time_since_first` attributes: the value restarts when the key expires, so a profile that's inactive for longer than the TTL counts as new when it returns. Pick a TTL longer than the gap you need to measure

## Compare how aggregations store values

Each [aggregation](/docs/signals/attributes/attributes/index.md#choose-an-aggregation) stores a different structure in each key. For attributes with a period, the structure repeats in every bucket, so the per-key limits apply to each bucket separately:

| Aggregation | What each key stores | Size |
| --- | --- | --- |
| `counter`, `sum` | One number | Smallest |
| `mean` | A sum and a count | Small |
| `min`, `max` | One value | Small |
| `first`, `last` | One value and its timestamp | Small, grows with the length of the value |
| `time_since_first`, `time_since_last` | One timestamp | Small |
| `most_frequent`, `least_frequent`, `category_count` | Up to 100 values, each with a count | Grows with the number of distinct values and their length |
| `unique_list` | Up to 100 values, each with when it was last seen | Grows with the number of distinct values and their length |
| `approx_count_distinct` | A HyperLogLog sketch | A few hundred bytes for a few values, up to 12 KB for many |

The aggregations that keep many values are the ones to plan for:

* A `unique_list` with a 90-day period can store up to 100 values in each of its 14 buckets, for up to 1,400 values per profile. Use a shorter period, or a criteria filter, when the property has many distinct values, such as article or product IDs
* A `category_count` over a property with a few distinct values, such as a page section, stays small. Over a property with many distinct values, such as a tag or a search term, each bucket can grow to 100 values
* An `approx_count_distinct` sketch can reach 12 KB per key once it holds many distinct values, and an attribute with a period stores one sketch per bucket. Prefer a lifetime attribute, or a short period, for properties with many distinct values

## Estimate storage for an attribute group

You can estimate how many keys an attribute group needs from two cases: profiles seen once, and profiles active every day. Real traffic sits between the two.

This example group is keyed on `domain_userid`:

| Attribute | Period | How long a one-off visitor's key stays | Keys for a daily visitor |
| --- | --- | --- | --- |
| `page_views_7d` | 7 days | 7.5 days | 15 |
| `categories_30d` | 30 days | 32 days | 16 |
| `articles_read_90d` | 90 days | 97 days | 14 |
| `minutes_since_last_visit` | Lifetime, 30-day TTL | 30 days | 1 |

A visitor who views one page creates four keys, one per attribute. Together they stay for 7.5 + 32 + 97 + 30 = 166.5 days. If the site gets one million new one-off visitors a day, the Profiles Store holds about 166 million keys for them once memory levels off, after about 97 days.

The 90-day attribute accounts for 97 of the 166.5 days, more than half of the keys. Replacing it with a 30-day attribute reduces the total to 101.5 days, about 40% fewer keys.

A visitor who returns every day keeps 46 keys: up to 15, 16, and 14 for the three windows, and one for the lifetime attribute. For active profiles, each window costs about the same whatever its length, so the number of windows matters more than how long they are.

## Reduce the storage your attribute groups use

These choices have the most effect, roughly in this order.

### Calculate each attribute on one attribute key

Signals stores each attribute separately for each attribute key. If you calculate the same attributes on `domain_userid` for your website, on your own user ID for your apps, and on `snowplow_id` for [identity resolution](/docs/signals/attributes/identity-resolution/index.md), each event updates every copy that matches its identifiers.

![Diagram: one page view carries domain_userid d123 and snowplow_id sp_001. It updates two attribute groups with the same four attributes, interests_by_device keyed on domain_userid and interests_by_person keyed on snowplow_id, so the attributes are stored twice.](../../images/attribute-storage-attribute-keys.svg)

In the diagram, one page view updates two attribute groups with the same four attributes:

1. The event carries `domain_userid` and the `snowplow_id` that Identities assigns.
2. The `interests_by_device` group, keyed on `domain_userid`, stores its four attributes.
3. The `interests_by_person` group, keyed on `snowplow_id`, stores the same four attributes again.

With identity resolution, your application can read attributes keyed on `snowplow_id` by `domain_userid` as a lookup identifier, so the per-device group isn't needed. Each lookup identifier value also takes one key, kept for as long as your longest-lived attribute keyed on `snowplow_id`.

### Use the shortest period that serves the decision

A one-off visitor's data stays for the full period plus one bucket. A 90-day window keeps it about 13 times longer than a 7-day window. Before you add a long window, check whether it changes what your application does compared to a shorter one.

### Limit the windows over the same property

Each period is a separate attribute with its own buckets. Counting the same property over 7, 14, 28, and 90 days stores four sets of buckets for every active profile. Two windows, such as 7 and 30 days, often support the same decisions.

### Filter out events and apps you don't use

Use [criteria](/docs/signals/attributes/attributes/index.md#filter-with-criteria) so that attributes only update for the events and apps your application uses. Every identifier that matches an attribute creates a profile, so bots, test apps, and other brands sharing the pipeline add keys you never read.

### Plan definition changes and clean-up

Changing any part of an attribute's definition, including the attribute group's TTL, creates a new attribute in the Profiles Store. The new attribute starts empty, and the keys of the old one stay until they expire. Memory can rise for up to one key lifetime after the change.

Unpublishing an attribute group version stops Signals updating its attributes. The keys expire after their lifetime, which frees the memory without further action. To remove them immediately, [delete the attribute group](/docs/signals/attributes/attribute-groups/index.md#delete-an-attribute-group).

To configure the settings on this page, see [Configure attributes](/docs/signals/attributes/attributes/index.md) and [Define attribute groups](/docs/signals/attributes/attribute-groups/index.md). For the components that calculate and store attributes, see [How Signals works](/docs/signals/concepts/index.md).
