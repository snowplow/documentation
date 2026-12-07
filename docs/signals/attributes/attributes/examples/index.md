---
title: "Attribute configuration examples"
sidebar_position: 20
sidebar_label: "Attribute examples"
description: "Complete Signals attribute configurations for counting events, tracking values and recency, summing values, and detecting cart abandonment, in Console and with the Python SDK."
keywords: ["signals attribute examples", "attribute recipes", "ecommerce attributes", "cart abandonment", "session attributes", "python sdk attributes"]
date: "2026-12-04"
content_type: reference
---

```mdx-code-block
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
```

Each example on this page is a complete attribute configuration that you can adapt. Most use the Python SDK. The ecommerce recipes also give the Console steps. For how to configure an attribute step by step, see [Configure attributes](/docs/signals/attributes/attributes/index.md). For every option, see [Attribute options reference](/docs/signals/attributes/attributes/reference/index.md).

The ecommerce recipes use the `snowplow_ecommerce_action` event and the `product` entity from the [Snowplow ecommerce events](/docs/events/ootb-data/ecommerce-events/index.md). The attribute key, such as `domain_sessionid` or `domain_userid`, is set on the [attribute group](/docs/signals/attributes/attribute-groups/index.md), not on the attribute, so it decides whether a recipe calculates per session or per user.

## Count events

These examples use the `counter` aggregation, optionally with criteria and a period.

### Minimal example

This is the minimum configuration needed to create an attribute:

```python
from snowplow_signals import Attribute, Event

my_attribute = Attribute(
    name="button_click_counter",
    type="int32",
    events=[
        Event(
            vendor="com.snowplowanalytics.snowplow",
            name="button_click",
            version="1-0-0",
        )
    ],
    aggregation="counter"
)
```

Once applied and active, this definition triggers every time Signals processes an event with the schema `iglu:com.snowplowanalytics.snowplow/button_click/jsonschema/1-0-0`. The stored attribute starts at 0 and increases by 1 with every `button_click` event.

### Filtered counter with a time window

Count `button_click` events only where the button `id` is `generate_emoji_btn`, over a rolling 10-minute window.

```python
from snowplow_signals import Attribute, Event, Criteria, Criterion, EventProperty
from datetime import timedelta

button_click_counter_attribute = Attribute(
    name="emoji_button_click_counter",
    description="The number of clicks for the 'generate emoji' button",
    type="int32",
    events=[
        Event(
            vendor="com.snowplowanalytics.snowplow",
            name="button_click",
            version="1-0-0",
        )
    ],
    aggregation="counter",
    criteria=Criteria(
        all=[
            Criterion.eq(
                EventProperty(
                    vendor="com.snowplowanalytics.snowplow",
                    name="button_click",
                    major_version=1,
                    path="id"
                ),
                "generate_emoji_btn"
            )
        ]
    ),
    period=timedelta(minutes=10),
    default_value=0
)
```

### Global event counter

Count all events over a 30-day rolling window, regardless of event type. This is useful for overall engagement scoring - no event enumeration required.

```python
from snowplow_signals import Attribute
from datetime import timedelta

n_events_30d = Attribute(
    name="n_events_30d",
    description="Total number of events in the last 30 days across all event types",
    type="int32",
    events=[],
    aggregation="counter",
    period=timedelta(days=30),
    default_value=0
)
```

Because `events` is empty, this attribute updates for every event Signals processes - page views, page pings, custom events, and any future event types are all included automatically.

### Product page views in the current session

Count the product pages a user views in the current session. The attribute counts `snowplow_ecommerce_action` events of type `product_view`, and the attribute group uses the `domain_sessionid` attribute key, so each session has its own count.

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

1. Open an attribute group with the `domain_sessionid` attribute key, or create one
2. Add an attribute named `product_view_count`
3. In the event filter, select `snowplow_ecommerce_action`
4. Choose the `counter` aggregation
5. Within **More options**, select **Lifetime** as the period, so the count covers the whole session
6. Within **More options**, add a criterion on the event property `type`, with the `=` operator and the value `product_view`

</TabItem>
<TabItem value="sdk" label="Python SDK">

```python
from snowplow_signals import (
    Attribute,
    Criteria,
    Criterion,
    Event,
    EventProperty,
    StreamAttributeGroup,
    domain_sessionid,
)

product_view_count = Attribute(
    name="product_view_count",
    description="Number of product page views in the session",
    type="int32",
    events=[
        Event(
            vendor="com.snowplowanalytics.snowplow.ecommerce",
            name="snowplow_ecommerce_action",
            version="1-0-2",
        )
    ],
    aggregation="counter",
    criteria=Criteria(
        all=[
            Criterion.eq(
                EventProperty(
                    vendor="com.snowplowanalytics.snowplow.ecommerce",
                    name="snowplow_ecommerce_action",
                    major_version=1,
                    path="type"
                ),
                "product_view"
            )
        ]
    ),
    default_value=0
)

session_ecommerce = StreamAttributeGroup(
    name="session_ecommerce",
    version=1,
    attribute_key=domain_sessionid,
    owner="user@company.com",
    attributes=[product_view_count],
)
```

</TabItem>
</Tabs>

If you track product pages as page views rather than ecommerce events, count `page_view` events instead, with a `like` criterion on the atomic `page_url` property, as in [Filter with criteria](/docs/signals/attributes/attributes/index.md#filter-with-criteria).

### Add-to-cart events per user over the last seven days

Count how many times each user added a product to their cart in the last seven days. The attribute counts `snowplow_ecommerce_action` events of type `add_to_cart` over a rolling 7-day period, and the attribute group uses the `domain_userid` attribute key.

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

1. Open an attribute group with the `domain_userid` attribute key, or create one
2. Add an attribute named `add_to_cart_count_7d`
3. In the event filter, select `snowplow_ecommerce_action`
4. Choose the `counter` aggregation
5. Within **More options**, set the period to a rolling time window of 7 days
6. Within **More options**, add a criterion on the event property `type`, with the `=` operator and the value `add_to_cart`

</TabItem>
<TabItem value="sdk" label="Python SDK">

```python
from datetime import timedelta
from snowplow_signals import (
    Attribute,
    Criteria,
    Criterion,
    Event,
    EventProperty,
    StreamAttributeGroup,
    domain_userid,
)

add_to_cart_count_7d = Attribute(
    name="add_to_cart_count_7d",
    description="Number of add to cart events in the last 7 days",
    type="int32",
    events=[
        Event(
            vendor="com.snowplowanalytics.snowplow.ecommerce",
            name="snowplow_ecommerce_action",
            version="1-0-2",
        )
    ],
    aggregation="counter",
    criteria=Criteria(
        all=[
            Criterion.eq(
                EventProperty(
                    vendor="com.snowplowanalytics.snowplow.ecommerce",
                    name="snowplow_ecommerce_action",
                    major_version=1,
                    path="type"
                ),
                "add_to_cart"
            )
        ]
    ),
    period=timedelta(days=7),
    default_value=0
)

user_ecommerce = StreamAttributeGroup(
    name="user_ecommerce",
    version=1,
    attribute_key=domain_userid,
    owner="user@company.com",
    attributes=[add_to_cart_count_7d],
)
```

</TabItem>
</Tabs>

The attribute counts add to cart events, not products: an event that adds several products counts once.

## Track values and recency

These examples keep a value from the events, such as the first, last, or most frequent value, a list of distinct values, or the time since an event.

### Last atomic property value

Track the most recent referrer source using the `mkt_medium` atomic property, calculated from either a page view or a custom event.

```python
from snowplow_signals import Attribute, Event, AtomicProperty

referrer_source_attribute = Attribute(
    name="referrer_source",
    description="Referrer",
    type="string",
    events=[
        Event(name="page_view", vendor="com.snowplowanalytics.snowplow", version="1-0-0"),
        Event(name="login_landing", vendor="com.business.example", version="1-0-0"),
    ],
    aggregation="last",
    property=AtomicProperty(name="mkt_medium"),
)
```

### First UTM medium across all events

Capture the first marketing medium seen for a user, checking all events that carry the `mkt_medium` atomic property.

```python
from snowplow_signals import Attribute, AtomicProperty

first_utm_medium = Attribute(
    name="first_utm_medium",
    description="First marketing medium seen across all events",
    type="string",
    events=[],
    aggregation="first",
    property=AtomicProperty(name="mkt_medium"),
)
```

Without an event filter, this attribute captures `mkt_medium` from any event that includes it, so you don't need to enumerate every event schema that might carry UTM parameters.

### Time since last event

Track how many minutes have passed since the user's most recent page view.

```python
from snowplow_signals import Attribute, Event

recency = Attribute(
    name="minutes_since_last_page_view",
    description="Minutes since the user's most recent page view",
    type="double",
    events=[
        Event(
            vendor="com.snowplowanalytics.snowplow",
            name="page_view",
            version="1-0-0",
        )
    ],
    aggregation="time_since_last",
    time_unit="min",
)
```

### Most frequent hour of day

Find the hour of the day when a user most commonly views pages, using a `date_part` modifier on `derived_tstamp`.

```python
from snowplow_signals import Attribute, Event, AtomicProperty

peak_hour = Attribute(
    name="peak_page_view_hour",
    description="Hour of the day with the most page views",
    type="int32",
    events=[
        Event(
            vendor="com.snowplowanalytics.snowplow",
            name="page_view",
            version="1-0-0",
        )
    ],
    aggregation="most_frequent",
    property=AtomicProperty(name="derived_tstamp", date_part="hour_of_day"),
)
```

The `hour_of_day` date part extracts the hour (0-23) from each event's timestamp before aggregation. Because `most_frequent` is used, the result is the single hour with the highest event count. Use `category_count` instead to get a count per hour, covering the hours the user was active — an hour with no events has no key in the result, rather than a key set to zero.

### Unique list of two properties (A/B test variants seen)

Track which A/B test variants a user has been exposed to, so you can personalize on what they've already seen. Each `experiment_view` event carries the experiment and the variant separately, and neither identifies the exposure on its own — it's the pair that does. Concatenating them into a single [calculated property](/docs/signals/attributes/attributes/index.md#calculated-properties) makes that pair the value the aggregation collects.

```python
from snowplow_signals import Attribute, Event, CalculatedProperty, EventProperty

experiment_variants_seen = Attribute(
    name="experiment_variants_seen",
    description="Distinct experiment and variant combinations seen",
    type="string_list",
    events=[
        Event(
            vendor="com.example",
            name="experiment_view",
            version="1-0-0",
        )
    ],
    aggregation="unique_list",
    property=CalculatedProperty(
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
    ),
)
```

Each event contributes one entry, such as `"exp3-blue"`, and `unique_list` keeps the distinct ones. If either property can be missing on an event, add [criteria](/docs/signals/attributes/attributes/index.md#filter-with-criteria) requiring both to be set: `concat` skips a null property, so an event with an experiment but no variant would otherwise contribute `"exp3"`, colliding with any other event that produces `"exp3"`.

### Last five product categories viewed

Keep the product categories a user has viewed, most recent last, so your application can show or recommend from the last five. The attribute collects the `category` property of the `product` entity from `snowplow_ecommerce_action` events of type `product_view`, with the `unique_list` aggregation, in an attribute group with the `domain_userid` attribute key.

Signals doesn't limit the list to five entries. A unique list holds up to 100 distinct values, ordered from least to most recently seen, and a category viewed again moves to the end of the list. Read the last five entries of the list in your application. See [Unique list ordering](/docs/signals/attributes/attributes/reference/index.md#unique-list-ordering).

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

1. Open an attribute group with the `domain_userid` attribute key, or create one
2. Add an attribute named `viewed_product_categories`
3. In the event filter, select `snowplow_ecommerce_action`
4. Choose the `unique_list` aggregation
5. In the property selector, open the **Entities** tab and select `category` from the `product` entity
6. Within **More options**, select a period: **Lifetime** keeps the list until its TTL expires, and a rolling time window, such as 30 days, keeps only recent views
7. Within **More options**, add a criterion on the event property `type`, with the `=` operator and the value `product_view`

</TabItem>
<TabItem value="sdk" label="Python SDK">

```python
from snowplow_signals import (
    Attribute,
    Criteria,
    Criterion,
    EntityProperty,
    Event,
    EventProperty,
    StreamAttributeGroup,
    domain_userid,
)

viewed_product_categories = Attribute(
    name="viewed_product_categories",
    description="Distinct product categories viewed, least to most recent",
    type="string_list",
    events=[
        Event(
            vendor="com.snowplowanalytics.snowplow.ecommerce",
            name="snowplow_ecommerce_action",
            version="1-0-2",
        )
    ],
    aggregation="unique_list",
    property=EntityProperty(
        vendor="com.snowplowanalytics.snowplow.ecommerce",
        name="product",
        major_version=1,
        path="category",
    ),
    criteria=Criteria(
        all=[
            Criterion.eq(
                EventProperty(
                    vendor="com.snowplowanalytics.snowplow.ecommerce",
                    name="snowplow_ecommerce_action",
                    major_version=1,
                    path="type"
                ),
                "product_view"
            )
        ]
    ),
)

user_browsing = StreamAttributeGroup(
    name="user_browsing",
    version=1,
    attribute_key=domain_userid,
    owner="user@company.com",
    attributes=[viewed_product_categories],
)
```

</TabItem>
</Tabs>

## Sum values

These examples use the `sum` aggregation, on one property or on a calculated property that combines several.

### Sum of an entity property

Sum the `price` of product entities in ecommerce events, counting only `transaction` events.

```python
from snowplow_signals import Attribute, Event, Criteria, Criterion, EntityProperty, EventProperty

my_new_attribute = Attribute(
    name="products_total_purchase_value",
    description="Total purchase value for all products",
    type="double",
    events=[
        Event(
            vendor="com.snowplowanalytics.snowplow.ecommerce",
            name="snowplow_ecommerce_action",
            version="1-0-2",
        )
    ],
    aggregation="sum",
    criteria=Criteria(
        all=[
            Criterion.eq(
                EventProperty(
                    vendor="com.snowplowanalytics.snowplow.ecommerce",
                    name="snowplow_ecommerce_action",
                    major_version=1,
                    path="type"
                ),
                "transaction"
            )
        ]
    ),
    property=EntityProperty(
        vendor="com.snowplowanalytics.snowplow.ecommerce",
        name="product",
        major_version=1,
        path="price",
    ),
    default_value=0
)
```

### Sum of several properties (order total)

Total what a user has spent, where each order event carries the subtotal, tax, and shipping as separate properties. A [calculated property](/docs/signals/attributes/attributes/index.md#calculated-properties) adds them together per event, and the `sum` aggregation then totals that across events.

```python
from snowplow_signals import Attribute, Event, CalculatedProperty, EventProperty

total_spend = Attribute(
    name="total_spend",
    description="Total spent, including tax and shipping",
    type="double",
    events=[
        Event(
            vendor="com.example",
            name="order_complete",
            version="1-0-0",
        )
    ],
    aggregation="sum",
    property=CalculatedProperty(
        operation="sum",
        properties=[
            EventProperty(
                vendor="com.example",
                name="order_complete",
                major_version=1,
                path="subtotal"
            ),
            EventProperty(
                vendor="com.example",
                name="order_complete",
                major_version=1,
                path="tax"
            ),
            EventProperty(
                vendor="com.example",
                name="order_complete",
                major_version=1,
                path="shipping"
            ),
        ]
    ),
)
```

The two uses of `sum` do different jobs: the operation adds properties within one event, and the aggregation adds the results across events. If any property is null on an event, the calculated property is null and that event contributes nothing to the total.

Make sure `tax` and `shipping` are always tracked, as `0` where none applies. Otherwise, an order without tax or shipping is left out of `total_spend` entirely, not only that amount. A nested `coalesce` can't substitute a default, because a calculated property can't contain another calculated property.

The total is only as complete as its inputs. There's no subtraction operation, so for discounts, use a subtotal with discounts already taken off, or track the discount as a negative amount and add it as another property.

Adding amounts in different currencies doesn't give a meaningful total. If you sell in more than one currency, add [criteria](/docs/signals/attributes/attributes/index.md#filter-with-criteria) on the currency property to keep one attribute per currency, or sum amounts your tracking has already converted to a single currency.

## Detect cart abandonment

A single attribute can't express "added to cart, but didn't buy", because each attribute has one aggregation. Instead, define three attributes in an attribute group with the `domain_sessionid` attribute key:

* `add_to_cart_count`: the number of `snowplow_ecommerce_action` events of type `add_to_cart` in the session
* `transaction_count`: the number of `snowplow_ecommerce_action` events of type `transaction` in the session
* `minutes_since_last_add_to_cart`: the time since the most recent add to cart event, from the `time_since_last` aggregation

A session is abandoning its cart when `add_to_cart_count` is greater than 0, `transaction_count` is 0, and `minutes_since_last_add_to_cart` is greater than the idle time you choose, such as 15 minutes. Your application applies this rule after it [retrieves the attributes](/docs/signals/applications/retrieve-attributes/index.md).

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

1. Open an attribute group with the `domain_sessionid` attribute key, or create one
2. Add an attribute named `add_to_cart_count`. Select `snowplow_ecommerce_action` in the event filter, and choose the `counter` aggregation. Within **More options**, select **Lifetime** as the period, and add a criterion on the event property `type`, with the `=` operator and the value `add_to_cart`.
3. Add an attribute named `transaction_count`, configured the same way, with the criterion value `transaction`
4. Add an attribute named `minutes_since_last_add_to_cart`. Select `snowplow_ecommerce_action` in the event filter, choose the `time_since_last` aggregation, and set the time unit to minutes. Within **More options**, add a criterion on the event property `type`, with the `=` operator and the value `add_to_cart`.

</TabItem>
<TabItem value="sdk" label="Python SDK">

```python
from snowplow_signals import (
    Attribute,
    Criteria,
    Criterion,
    Event,
    EventProperty,
    StreamAttributeGroup,
    domain_sessionid,
)

ecommerce_action = Event(
    vendor="com.snowplowanalytics.snowplow.ecommerce",
    name="snowplow_ecommerce_action",
    version="1-0-2",
)

action_type = EventProperty(
    vendor="com.snowplowanalytics.snowplow.ecommerce",
    name="snowplow_ecommerce_action",
    major_version=1,
    path="type"
)

add_to_cart_count = Attribute(
    name="add_to_cart_count",
    description="Number of add to cart events in the session",
    type="int32",
    events=[ecommerce_action],
    aggregation="counter",
    criteria=Criteria(all=[Criterion.eq(action_type, "add_to_cart")]),
    default_value=0
)

transaction_count = Attribute(
    name="transaction_count",
    description="Number of transactions in the session",
    type="int32",
    events=[ecommerce_action],
    aggregation="counter",
    criteria=Criteria(all=[Criterion.eq(action_type, "transaction")]),
    default_value=0
)

minutes_since_last_add_to_cart = Attribute(
    name="minutes_since_last_add_to_cart",
    description="Minutes since the most recent add to cart event in the session",
    type="double",
    events=[ecommerce_action],
    aggregation="time_since_last",
    time_unit="min",
    criteria=Criteria(all=[Criterion.eq(action_type, "add_to_cart")]),
)

session_cart = StreamAttributeGroup(
    name="session_cart",
    version=1,
    attribute_key=domain_sessionid,
    owner="user@company.com",
    attributes=[
        add_to_cart_count,
        transaction_count,
        minutes_since_last_add_to_cart,
    ],
)
```

</TabItem>
</Tabs>

The `time_since_last` value is recomputed when you retrieve it, so it grows while the session is idle. See [Time since aggregations](/docs/signals/attributes/attributes/reference/index.md#time-since-aggregations).

For more on the options used in these examples, see [Attribute options reference](/docs/signals/attributes/attributes/reference/index.md).
