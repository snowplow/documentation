---
title: "Configure attributes"
sidebar_position: 30
sidebar_label: "Configure attributes"
description: "Define individual attributes within attribute groups by selecting event schemas or event specifications, properties, and aggregation types. Use time periods and criteria filters to control when attributes update."
keywords: ["attributes", "aggregations", "event selection", "criteria filters", "property selection", "python sdk attributes", "attribute configuration"]
date: "2026-03-03"
content_type: how-to
---

```mdx-code-block
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
```

[Attributes](/docs/signals/concepts/index.md#attribute-groups) are defined as part of attribute groups. To create an attribute, you'll need to set:
* A name that describes the attribute
* Optionally, which event schema or event specification to calculate it from (leave empty to include all events)
* What property in the schema to consider for the calculation
* What kind of aggregation you want to calculate over time, e.g. `mean` or `last`

Attribute calculation starts when the definitions are published. To include events from before then, enable [backfill](/docs/signals/attributes/attribute-groups/index.md#backfill-attributes) on a stream attribute group.

This page covers the configuration task. For every option, aggregation, calculated property operation, date part, and criteria operator, see [Attribute options reference](/docs/signals/attributes/attributes/reference/index.md). For complete configurations, see [Attribute configuration examples](/docs/signals/attributes/attributes/examples/index.md).

## Before you begin

To configure an attribute, you need:
* An [attribute group](/docs/signals/attributes/attribute-groups/index.md) to add the attribute to
* To use the Python SDK, a Signals client: see [Connect with SDKs or API](/docs/signals/connection/index.md)

To combine attributes, for example as a ratio, see [Add formula attributes](/docs/signals/attributes/attribute-groups/index.md#add-formula-attributes).

## Configure the attribute

Every attribute requires an [aggregation](#choose-an-aggregation) to calculate. You can optionally restrict which [events](#select-events) are included — leave the event filter empty to include all event types. Most aggregations also operate on a [property](#select-a-property) of those events. The [time period](#set-the-period) and [criteria](#filter-with-criteria) settings are optional refinements.

In Console, open your attribute group and use the attribute configuration interface to fill in the fields. The time period and criteria settings are within **More options**.

![Attribute configuration interface showing name, event filter, and aggregation options](../../images/attribute-group-attributes.png)

With the Python SDK, these settings are arguments to the `Attribute` class, listed in [All attribute options](/docs/signals/attributes/attributes/reference/index.md#all-attribute-options).

<Steps>

### Select events

Use the event filter to choose which event types to calculate the attribute from. The event filter is optional — leaving it empty means the attribute is calculated from all event types.

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

![Event filter dropdown showing available event specifications, Snowplow, and custom event schemas](../../images/attribute-event-specs.png)

Click the dropdown to see the available events, listed by name and vendor:

* **Event Specifications**: select any [event specification](/docs/event-studio/tracking-plans/event-specifications/index.md) from an existing [tracking plan](/docs/event-studio/tracking-plans/index.md).
* **Snowplow events**: select any built-in Snowplow or [Iglu Central](https://iglucentral.com) schema. [Structured](/docs/events/custom-events/index.md#structured-events) events aren't listed here. To calculate an attribute from them, see [Calculate attributes from structured events](#calculate-attributes-from-structured-events).
* **Custom events**: select any schema or data structure available within your pipeline.

:::note[Searching for events]
The search finds direct matches only, so use the exact name of the event, schema, or vendor.
:::

:::tip[Matching all events]
To calculate an attribute across all event types — for example, a total event counter or the first value of an atomic field seen across your entire pipeline — leave the event filter empty. The attribute will then update for every event Signals processes, regardless of schema.
:::

Once you've selected an event and version, click **Confirm** to add the attribute to your attribute group.

</TabItem>
<TabItem value="sdk" label="Python SDK">

The `events` list describes the types of events the attribute is calculated from, as references to Snowplow event schemas. Pass an empty list (`events=[]`) to match all event types.

An `Event` accepts `name`, `vendor`, and `version` parameters, described in [Event arguments](/docs/signals/attributes/attributes/reference/index.md#event-arguments). All parameters are optional and work as wildcards. Some examples:

```python
# A specific event version
Event(
    name="destination",
    vendor="com.snowplowanalytics.snowplow.media",
    version="2-0-2"
)

# All versions of an event
Event(
    name="destination",
    vendor="com.snowplowanalytics.snowplow.media",
)

# All events for a vendor
Event(vendor="com.snowplowanalytics.snowplow.media")

# Built-in Snowplow events
sp_page_view = Event(name="page_view", vendor="com.snowplowanalytics.snowplow", version="1-0-0")
sp_page_ping = Event(name="page_ping", vendor="com.snowplowanalytics.snowplow", version="1-0-0")
# Structured events
sp_structured = Event(name="event", vendor="com.google.analytics", version="1-0-0")

# All event types (empty list — attribute fires for every event)
events=[]
```

</TabItem>
</Tabs>

### Choose an aggregation

Choose the calculation Signals performs over the matching events, such as `counter`, `sum`, `last`, or `unique_list`. Each aggregation needs a particular property type, and some have limits or extra arguments. For the full list, see [Aggregations](/docs/signals/attributes/attributes/reference/index.md#aggregations).

A property isn't used for `counter` aggregation. To only count events with a specific property value, use a [criteria filter](#filter-with-criteria).

Most frequent, least frequent, category count, unique list, and approx count distinct keep many values per profile, and an approx count distinct sketch can reach 12 KB. A windowed attribute keeps a separate copy in each of its [time buckets](/docs/signals/concepts/index.md#how-attributes-are-stored), so a 90-day unique list can hold up to 1,400 values per profile. For properties with many distinct values, such as article IDs, tags, or search terms, use a lifetime attribute, a short period, or a [criteria filter](#filter-with-criteria).

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

Select the aggregation type from the dropdown in the attribute configuration interface.

</TabItem>
<TabItem value="sdk" label="Python SDK">

Set the `aggregation` argument using the lowercase snake_case version of the aggregation name, e.g. `"counter"`, `"most_frequent"`, `"approx_count_distinct"`.

For `time_since_last` and `time_since_first`, also set `time_unit`. See [Time since aggregations](/docs/signals/attributes/attributes/reference/index.md#time-since-aggregations).

</TabItem>
</Tabs>

### Select a property

You can calculate attributes based on properties in any part of your events:
* [Atomic](/docs/fundamentals/canonical-event/index.md) properties: available for all events
* Event schema properties: properties within your chosen event
* Entity properties: properties from schemas tracked as entities with your chosen event
* Calculated properties: a value derived by combining other properties, described in [Calculated properties](#calculated-properties)

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

![Property selection interface with atomic, event schema, and entity property tabs](../../images/attribute-property-selector.png)

Click **Confirm** to specify the property for this attribute.

</TabItem>
<TabItem value="sdk" label="Python SDK">

Use the `property` argument on `Attribute` with one of these helper classes:

* `AtomicProperty` — targets atomic properties in the event payload
* `EventProperty` — targets properties in the event data structure
* `EntityProperty` — targets properties in entity data structures
* `CalculatedProperty` — combines several of these property classes into a derived value, described in [Calculated properties](#calculated-properties)

```python
# Atomic property
AtomicProperty(name="app_id")

# Property in an event data structure
EventProperty(
    vendor="com.example",
    name="test_event",
    major_version=1,
    path="action"
)

# Property in an entity
EntityProperty(
    vendor="com.example",
    name="user_context",
    major_version=1,
    path="age"
)
```

</TabItem>
</Tabs>

To transform a timestamp property, for example into an hour of day, see [Apply a date part](#apply-a-date-part).

### Set the period

Every stream attribute has a period that controls the time window for the calculation. Choose a rolling time window (for example, 7 days or 15 minutes) to aggregate over recent events, or select **Lifetime** to aggregate over all available data.

A lifetime attribute and a windowed attribute answer different questions, and they need different amounts of memory in the Profiles Store:

| | Lifetime attribute | Windowed attribute |
| --- | --- | --- |
| Value | Everything since the profile was first seen, while it stays active | Only events inside the window |
| Keys per active profile | One | About 15, whatever the length of the window |
| How long an inactive profile's data stays | The TTL | The period |
| Use it for | Totals, first and last values, time since an event | Recent behavior, trends, interests that change |

A counter with a long TTL and a counter with a long window can look alike, but the lifetime counter keeps adding up for as long as the profile returns, while the windowed counter drops old events. If your application only needs to know whether something happened recently, a lifetime `time_since_last` attribute does it with one key. See [How attributes are stored](/docs/signals/concepts/index.md#how-attributes-are-stored) for details.

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

Select the period when creating or editing an attribute.

When you select a rolling time window, Signals only includes events within that window in the calculation:

![Period configuration set to a rolling time window](../../images/attribute-set-period.png)

When you select **Lifetime**, a **Time to live (TTL)** field appears. TTL controls how long a stale value is retained in the Profiles Store before it is deleted. The default is 7 days. If Signals processes a new event that updates the attribute, the TTL timer resets.

![Period set to Lifetime with TTL configuration](../../images/attribute-set-period-lifetime.png)

</TabItem>
<TabItem value="sdk" label="Python SDK">

Set `period` on your `Attribute` using a Python `timedelta`. For lifetime attributes, omit `period` and set `ttl` instead:

```python
from datetime import timedelta

# Rolling period
my_attribute = Attribute(
    ...,
    period=timedelta(minutes=10),
)

# Lifetime with TTL
my_lifetime_attribute = Attribute(
    ...,
    ttl=timedelta(days=7),
)
```

</TabItem>
</Tabs>

### Filter with criteria

Use criteria to filter the events used to calculate an attribute. They allow you to be specific about which subsets of events should trigger attribute updates. For example, instead of counting all page views in a user's session, you may wish to calculate only views for the homepage, or a login page.

For the `all` and `any` arguments and every operator, see [Criteria operators](/docs/signals/attributes/attributes/reference/index.md#criteria-operators).

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

Find the criteria option within **More options**.

Defining criteria has three steps:
1. Select which property to filter on, similarly to the property selection for the attribute
2. Choose which logical operator to use
3. Enter the value to filter on

If you enter multiple criteria, you will have the option to require `all` or `any` of them to be met for the attribute to update.

![Criteria filter configuration with property selection, operator, and value fields](../../images/attribute-criteria.png)

Click **Done** to save the criteria when you're finished.

</TabItem>
<TabItem value="sdk" label="Python SDK">

The `criteria` argument takes a `Criteria` object, which contains `Criterion` conditions. Require `all` or `any` of the conditions, and build each condition with a `Criterion` operator method, such as `.eq`, `.like`, or `.in_list`.

For example, to calculate an attribute for page views of either the FAQs or contact page:

```python
from snowplow_signals import Criteria, Criterion, AtomicProperty

criteria = Criteria(
    any=[
        Criterion.like(AtomicProperty(name="page_url"), "%/faq%"),
        Criterion.like(AtomicProperty(name="page_url"), "%/contact-us%"),
    ]
)
```

</TabItem>
</Tabs>

### Test the attribute

Before you publish, test the attribute group to check the calculated values against recent events in your warehouse. See [Test attribute definitions](/docs/signals/attributes/attribute-groups/index.md#test-attribute-definitions).

</Steps>

## Use advanced property options

The steps in [Configure the attribute](#configure-the-attribute) cover most attributes. Use these options when a single property doesn't hold the value you need, or when the events you want have no schema of their own.

### Calculated properties

A calculated property combines the values of other properties from the same event into a single derived value, using one of a fixed set of operations. The properties you combine can mix atomic, event, and entity properties.

For the available operations, their input types, null behavior, and limits, see [Calculated property operations](/docs/signals/attributes/attributes/reference/index.md#calculated-property-operations).

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

In the property picker, select two or more properties using the checkboxes in the **Atomic**, **Event**, and **Entities** tabs. Selections are kept as you switch tabs, so you can combine properties from different sources. Once two are selected, a **Calculated property** panel appears.

In the panel:
1. Drag the properties into the order you want. Order matters for `concat`, which joins values in that order, and for `coalesce`, which returns the first non-null value.
2. For a timestamp property, optionally choose a granularity next to its name in the panel to apply a [date part](#apply-a-date-part).
3. Choose an operation.
4. For `concat`, optionally enter a separator.

Click **Confirm** to use the calculated property for this attribute.

![Calculated property panel combining geo_country and geo_city with the concat operation and a hyphen separator](../../images/calculated-properties.png)

The picker only lists properties compatible with the attribute's aggregation, so choose the aggregation first. For example, to concatenate `geo_country` and `geo_city` as in the screenshot, use an aggregation such as `last` or `unique_list`: numeric aggregations such as `sum` hide string properties.

The aggregation also decides which operations are offered. With `sum`, `mean`, `min`, or `max`, you can choose `sum`, `product`, `min`, `max`, or `coalesce`, but not `concat`. With `time_since_last` or `time_since_first`, you can only select one property, so calculated properties aren't available.

</TabItem>
<TabItem value="sdk" label="Python SDK">

Use `CalculatedProperty` with an `operation` and a list of `properties` to combine. For example, to build an experiment and variant identifier from two event properties:

```python
CalculatedProperty(
    operation="concat",
    separator="-",
    properties=[
        EventProperty(
            vendor="com.example",
            name="experiment_view",
            major_version=1,
            path="experimentId"
        ),
        EventProperty(
            vendor="com.example",
            name="experiment_view",
            major_version=1,
            path="variantId"
        ),
    ]
)
```

</TabItem>
</Tabs>

### Apply a date part

When a property holds a date-time value, you can apply an optional `date_part` modifier to transform the timestamp before aggregation. This is useful for seasonality analysis (busiest hour of day, most active day of week) and active-period tracking (distinct active days or months).

Date parts only work on date-time properties, with some aggregations, and the attribute `type` must match the date part's output. For the date parts and these rules, see [Date parts](/docs/signals/attributes/attributes/reference/index.md#date-parts).

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

Select a date part from the dropdown that appears when you choose a date-time property. Leave it unset to use the raw timestamp value.

</TabItem>
<TabItem value="sdk" label="Python SDK">

Set the `date_part` argument on `AtomicProperty`, `EventProperty`, or `EntityProperty`:

```python
# Most frequent hour of day from derived_tstamp
AtomicProperty(name="derived_tstamp", date_part="hour_of_day")

# Distinct active days from a custom event timestamp
EventProperty(
    vendor="com.example",
    name="session_heartbeat",
    major_version=1,
    path="heartbeat_time",
    date_part="active_day"
)
```

</TabItem>
</Tabs>

### Calculate attributes from structured events

[Structured events](/docs/events/custom-events/index.md#structured-events) don't have their own schema. Their data is stored in the `se_category`, `se_action`, `se_label`, `se_property`, and `se_value` [atomic properties](/docs/fundamentals/canonical-event/index.md#structured-events), which are only populated for structured events.

To calculate an attribute from structured events, leave the event filter set to all events, and add a [criteria](#filter-with-criteria) filter on one or more of the `se_` properties. Events without a value for that property, such as page views, don't match the criteria, so only the structured events you've described update the attribute.

You can also use the `se_` properties as the attribute's [property](#select-a-property). For example, use `se_label` with a `unique_list` aggregation, or `se_value` with a `sum` aggregation.

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

To count the structured events with category `Product` and action `View`:

1. Leave the event filter as **All events**
2. Choose the `counter` aggregation
3. Within **More options**, add a criterion on the atomic property `se_category`, with the `=` operator and the value `Product`
4. Add a second criterion on `se_action`, with the `=` operator and the value `View`, and require `all` criteria to be met

You'll find the `se_` properties on the **Atomic** tab of the property selector.

</TabItem>
<TabItem value="sdk" label="Python SDK">

This example counts the structured events with category `Product` and action `View`:

```python
from snowplow_signals import Attribute, Criteria, Criterion, AtomicProperty

product_views = Attribute(
    name="product_view_count",
    description="Number of structured events with category Product and action View",
    type="int32",
    events=[],
    aggregation="counter",
    criteria=Criteria(
        all=[
            Criterion.eq(AtomicProperty(name="se_category"), "Product"),
            Criterion.eq(AtomicProperty(name="se_action"), "View"),
        ]
    ),
    default_value=0
)
```

With the Python SDK, you can also restrict the attribute to structured events by passing `Event(name="event", vendor="com.google.analytics", version="1-0-0")` in `events`, together with the same criteria.

</TabItem>
</Tabs>

For every attribute option, see [Attribute options reference](/docs/signals/attributes/attributes/reference/index.md). For complete configurations, including ecommerce recipes, see [Attribute configuration examples](/docs/signals/attributes/attributes/examples/index.md). To make the attributes available to your applications, [publish the attribute group](/docs/signals/attributes/attribute-groups/index.md#publish-attribute-groups).
