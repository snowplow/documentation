---
title: "Attribute options reference"
sidebar_position: 10
sidebar_label: "Attribute options reference"
description: "Every option for a Signals attribute: Attribute and Event arguments, aggregation types, calculated property operations, date parts, and criteria operators."
keywords: ["signals attributes", "attribute options", "aggregations", "calculated properties", "date parts", "criteria operators", "python sdk attribute"]
date: "2026-12-04"
content_type: reference
---

This page lists every option you can set on a Signals attribute, for lookup while you configure one. For the task itself, in Console or with the Python SDK, see [Configure attributes](/docs/signals/attributes/attributes/index.md). For complete configurations, see [Attribute configuration examples](/docs/signals/attributes/attributes/examples/index.md).

## Parameters

The Python SDK arguments on this page map to the fields in the Console attribute configuration interface.

### All attribute options

This table lists all available arguments for a Python SDK `Attribute`.

<ParamTable>
  <Param name="name" type="string" required>
    The name of the attribute.
  </Param>
  <Param name="description" type="string">
    The description of the attribute.
  </Param>
  <Param name="events" type="list of Event">
    List of Snowplow `Event`s to calculate the attribute from. Pass an empty list or omit to match all event types (`snowplow-signals` 0.4.8 or later). See [Event arguments](#event-arguments).
  </Param>
  <Param name="aggregation" type="string" required>
    The calculation to perform. One of: `counter`, `sum`, `min`, `max`, `mean`, `first`, `last`, `most_frequent`, `least_frequent`, `approx_count_distinct`, `category_count`, `unique_list`, `time_since_last`, `time_since_first`. See [Aggregations](#aggregations).
  </Param>
  <Param name="type" type="string" required>
    The type of the aggregation result. One of: `bytes`, `string`, `int32`, `int64`, `double`, `float`, `bool`, `dict`, `unix_timestamp`, `bytes_list`, `string_list`, `int32_list`, `int64_list`, `double_list`, `float_list`, `bool_list`, `unix_timestamp_list`.
  </Param>
  <Param name="criteria" type="Criteria">
    Filters to apply to events. See [Criteria operators](#criteria-operators).
  </Param>
  <Param name="property" type="Property">
    The property to use in the aggregation: an `AtomicProperty`, `EventProperty`, `EntityProperty`, or a `CalculatedProperty` that [combines several](#calculated-property-operations).
  </Param>
  <Param name="period" type="timedelta">
    The time window over which to calculate the aggregation, or `Lifetime` to aggregate over all available data.
  </Param>
  <Param name="ttl" type="timedelta">
    Time-to-live for lifetime attributes (no `period`). Falls back to the attribute group TTL if not set. Cannot be used together with `period`.
  </Param>
  <Param name="time_unit" type="string">
    The unit for `time_since_last`/`time_since_first` results. One of: `s`, `min`, `h`, `d`. Required for `time_since_last`/`time_since_first`. Needs `snowplow-signals` 0.4.8 or later.
  </Param>
  <Param name="default_value">
    Default value if aggregation returns no results.
  </Param>
</ParamTable>

### Event arguments

An `Event` in the `events` list accepts these parameters. All parameters are optional and work as wildcards.

<ParamTable>
  <Param name="name" type="string">
    `event_name` column in `atomic.events` table.
  </Param>
  <Param name="vendor" type="string">
    `event_vendor` column in `atomic.events` table.
  </Param>
  <Param name="version" type="string">
    `event_version` column in `atomic.events` table.
  </Param>
</ParamTable>

### Aggregations

Signals supports these aggregation types:

| Aggregation | Description | Required property type in schema | Notes |
| --- | --- | --- | --- |
| Counter | Count events | No property used for this aggregation | |
| Sum | Sum of property values | Numeric | |
| Min | Minimum property value | Numeric | |
| Max | Maximum property value | Numeric | |
| Mean | Average of property values | Numeric | |
| First | First property value seen | String, Numeric, Boolean | Earliest by `derived_tstamp`, not by arrival order |
| Last | Last property value seen | String, Numeric, Boolean | Latest by `derived_tstamp`, not by arrival order |
| Most Frequent | Most frequent property value seen | String, Numeric, Boolean | Tracks up to 100 distinct values; ties are broken arbitrarily |
| Least Frequent | Least frequent property value seen | String, Numeric, Boolean | Tracks up to 100 distinct values; ties are broken arbitrarily |
| Approx Count Distinct | Approximate distinct count ([HyperLogLog](https://redis.io/docs/latest/develop/data-types/probabilistic/hyperloglogs/)) | String, Numeric, Boolean | Approximate, with a typical error around 1%. Don't use where an exact count matters |
| Category Count | Dictionary of unique values and their counts | String, Numeric, Boolean | Keeps the 100 highest-count values; lower-count values are dropped |
| Unique List | List of unique property values | String, Numeric, Boolean | Ordered oldest to newest by `derived_tstamp`, capped at 100 values. See [Unique list ordering](#unique-list-ordering) |
| Time Since Last | Duration since the most recent matching event | Always uses `derived_tstamp` | Requires `time_unit`. Result type must be `float` or `double`. See [Time since aggregations](#time-since-aggregations) |
| Time Since First | Duration since the earliest matching event | Always uses `derived_tstamp` | Requires `time_unit`. Result type must be `float` or `double`. See [Time since aggregations](#time-since-aggregations) |

With the Python SDK, set the `aggregation` argument using the lowercase snake_case version of the aggregation name, e.g. `"counter"`, `"most_frequent"`, `"approx_count_distinct"`.

A property isn't used for `counter` aggregation. To only count events with a specific property value, use a criteria filter.

Attributes calculated over high-cardinality properties, such as a product ID or a search term, can exceed the 100-value limits in the aggregations table. Consider a criteria filter to narrow the set of events, or a lower-cardinality property.

#### Unique list ordering

A unique list is ordered by when each value was *most recently* seen, oldest first. Seeing a value again doesn't add a second entry: it moves the existing entry to the end of the list. For example, viewing pages `/home`, `/products`, then `/home` again produces `["/products", "/home"]`.

This also determines which values are dropped once the list reaches 100 entries: the least recently seen value is removed first, so a frequently repeated value is retained even if it was first seen long ago.

#### Time since aggregations

The `time_since_last` and `time_since_first` aggregations measure how long ago the most recent or earliest matching event occurred. The result is a fractional duration in the unit you choose with the `time_unit` argument: `s` (seconds), `min` (minutes), `h` (hours), or `d` (days).

These aggregations always operate on the event's `derived_tstamp` property. You don't need to set a `property` - it defaults to `derived_tstamp`, and no other property is accepted. The result type must be `float` or `double`.

The value is recomputed at read time, so it reflects the elapsed time between the stored event timestamp and the moment the attribute is retrieved. The result is never negative - if the stored event timestamp is later than the retrieval time (which can happen with out-of-order events), the value is clamped at 0.

### Calculated property operations

A calculated property combines the values of other properties from the same event into a single derived value, using one of a fixed set of operations. The properties you combine can mix atomic, event, and entity properties. To build one, see [Calculated properties](/docs/signals/attributes/attributes/index.md#calculated-properties).

Calculated properties work in both aggregations and [criteria](#criteria-operators). They aren't supported as [attribute keys](/docs/signals/attributes/attribute-keys/index.md) or in [agentic contexts](/docs/signals/agentic-contexts/index.md). A calculated property can't contain another calculated property.

These operations are available:

| Operation | Input types | Output type | Null behavior |
| --- | --- | --- | --- |
| `concat` | String, integer | String | Null properties are skipped, and the remaining values are joined. Null only if every property is null |
| `sum` | Integer, number | Integer if every property is an integer, otherwise number | Null if any property is null |
| `product` | Integer, number | Integer if every property is an integer, otherwise number | Null if any property is null |
| `min` | Integer, number | Integer if every property is an integer, otherwise number | Null if any property is null |
| `max` | Integer, number | Integer if every property is an integer, otherwise number | Null if any property is null |
| `coalesce` | String, integer, number, or boolean, and every property must be the same type | Same as the properties | Returns the first non-null property, in order. Null only if every property is null |

`concat` accepts string and integer properties only. It accepts an optional `separator` argument, inserted between the non-null values and defaulting to an empty string. Setting a separator on any other operation is rejected.

Every operation except `coalesce` needs at least two properties, and no operation accepts more than 50.

:::note[Nulls behave differently per operation]
A skipped `concat` property takes its separator with it. Concatenating `experimentId` and `variantId` with a `-` separator gives `exp3-blue` when both are populated, but `exp3` when `variantId` is null, not `exp3-`.

For `sum`, `product`, `min`, and `max`, a null property isn't treated as zero: it makes the whole result null, and the event contributes nothing to the aggregation.
:::

### Date parts

When a property holds a date-time value, you can apply an optional `date_part` modifier to transform the timestamp before aggregation. To set one, see [Apply a date part](/docs/signals/attributes/attributes/index.md#apply-a-date-part).

There are two families of date part:

| Family | Date parts | Output | Example |
| --- | --- | --- | --- |
| Extract | `hour_of_day`, `day_of_week`, `month_of_year` | Integer (cyclical component) | `hour_of_day` on `2024-03-15T14:30:00` returns `14` |
| Truncate | `active_day`, `active_week`, `active_month` | Date string (truncated to boundary) | `active_day` on `2024-03-15T14:30:00` returns `2024-03-15` |

For `day_of_week`, values follow ISO 8601: 1 = Monday through 7 = Sunday.

Date parts are only valid on date-time properties. For atomic properties, this means the timestamp fields (`derived_tstamp`, `collector_tstamp`, `dvce_created_tstamp`, `dvce_sent_tstamp`, `refr_dvce_tstamp`, `etl_tstamp`, `true_tstamp`). For event and entity properties, the property's schema must declare `format: date-time` at the target path.

Not all aggregations support date parts. These aggregations work with `date_part`:

| Aggregation | Example use |
| --- | --- |
| Most Frequent | Busiest hour of day, most common active day |
| Least Frequent | Quietest hour, rarest weekday |
| First | Hour of day of the earliest event |
| Last | Day of week of the most recent event |
| Unique List | List of distinct active days |
| Category Count | Hour-of-day histogram |
| Approx Count Distinct | Approximate number of distinct active days |

The declared attribute `type` must match the date part family's output:
- Extract date parts (`hour_of_day`, `day_of_week`, `month_of_year`) require `int32` or `int64` (or `int32_list`/`int64_list` for `unique_list`)
- Truncate date parts (`active_day`, `active_week`, `active_month`) require `string` (or `string_list` for `unique_list`)

Both restrictions, the supported aggregations and the required attribute type, apply to an attribute whose value is itself the date part. Inside a [calculated property](#calculated-property-operations), each property you combine can carry its own date part, and neither restriction applies: the date part contributes its output type as one input to the operation, so any aggregation compatible with the operation's result works. For example, `hour_of_day` on a timestamp can be summed with an integer property, or `active_day` concatenated with a string property.

### Criteria operators

The `criteria` argument takes a `Criteria` object, which contains `Criterion` conditions. To add criteria, see [Filter with criteria](/docs/signals/attributes/attributes/index.md#filter-with-criteria).

<ParamTable>
  <Param name="all" type="list of Criterion">
    All conditions must be met.
  </Param>
  <Param name="any" type="list of Criterion">
    At least one condition must be met.
  </Param>
</ParamTable>

Use `Criterion` operator methods to define filtering rules:
* `.eq` — equality (`=`)
* `.neq` — non-equality (`!=`)
* `.gt` — greater than
* `.gte` — greater than or equal to
* `.lt` — less than
* `.lte` — less than or equal to
* `.like` — pattern match (`LIKE`)
* `.in_list` — value in list (`IN`)

## Example

This attribute uses most of the options in [All attribute options](#all-attribute-options). It counts page views of the FAQ pages over a rolling 7-day window, for each value of the attribute group's [attribute key](/docs/signals/attributes/attribute-keys/index.md):

```python
from datetime import timedelta
from snowplow_signals import Attribute, AtomicProperty, Criteria, Criterion, Event

faq_page_views = Attribute(
    name="faq_page_views_7d",
    description="Page views of the FAQ pages in the last 7 days",
    type="int32",
    events=[
        Event(
            vendor="com.snowplowanalytics.snowplow",
            name="page_view",
            version="1-0-0",
        )
    ],
    aggregation="counter",
    criteria=Criteria(
        any=[
            Criterion.like(AtomicProperty(name="page_url"), "%/faq%"),
        ]
    ),
    period=timedelta(days=7),
    default_value=0,
)
```

The `counter` aggregation doesn't use a `property`, and `ttl` isn't set because the attribute has a `period`. For more configurations, including calculated properties and date parts, see [Attribute configuration examples](/docs/signals/attributes/attributes/examples/index.md).

## Version applicability

Console supports every option on this page. With the Python SDK, these options need `snowplow-signals` version 0.4.8 or later:

* `time_unit`, for the `time_since_last` and `time_since_first` aggregations
* `date_part` on a property
* An empty or omitted `events` list, to match all event types
