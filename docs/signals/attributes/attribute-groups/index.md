---
title: "Define attribute groups"
sidebar_position: 20
sidebar_label: "Define attribute groups"
description: "Define attribute groups to calculate behavioral data from real-time event streams or sync pre-calculated warehouse tables. Configure attributes, formula attributes, attribute keys, TTL lifetimes, and test definitions before publishing."
keywords: ["attribute groups", "stream attributes", "warehouse attributes", "attribute keys", "ttl", "backfill", "python sdk attribute groups", "stream attribute group", "formula attributes", "derived attributes", "ratios"]
date: "2026-03-03"
content_type: how-to
---

```mdx-code-block
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
```

Define the behavior you want to capture in [attribute groups](/docs/signals/concepts/index.md#attribute-groups). Each attribute group has an attribute key, a data source, and the attributes to calculate or sync. Signals calculates attributes from your event stream, or syncs pre-calculated values from your warehouse.

Define an attribute group in the order the decisions depend on each other: choose the attribute key, then the data source, then add the attributes. Test the definitions, then publish the attribute group so Signals starts populating the Profiles Store.

## Before you begin

You need:

* Signals set up on your pipeline. See [Set up Signals](/docs/signals/setup/index.md).
* To use the Python SDK, a Signals client. See [Connect to Signals](/docs/signals/connection/index.md).
* Events that carry the identifier your attribute key uses. See [Send events to Signals](/docs/signals/data-sources/events/index.md).
* A Snowflake, BigQuery, or Databricks warehouse connection, if you want to test attribute definitions, backfill stream attributes, or sync a warehouse table.
* To add formula attributes with the Python SDK, `snowplow-signals` version 0.5.0 or later.

## Define and publish an attribute group

Follow these steps in Console or with the Python SDK.

<Steps>

### Choose an attribute key

The [attribute key](/docs/signals/concepts/index.md#attribute-keys) is the identifier Signals calculates attributes against, such as `domain_sessionid` for a session or `user_id` for a logged-in user. Your application reads the attributes by the same key. See [Choose an attribute key](/docs/signals/attributes/attribute-keys/index.md) to pick a built-in key or define a custom one.

### Choose a data source

There are two [data sources](/docs/signals/concepts/index.md#choose-a-data-source) to choose from:

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

To create an attribute group, go to **Signals** > **Attribute groups** in Snowplow Console and follow the instructions.

![Create attribute group form with name, description, data source, and owner fields](../../images/attribute-group-create.png)

The first step is to specify:
* A unique name
* An optional description
* The email address of the primary owner or maintainer
* Which data source you want to use

The data sources are:

* **Stream**: real-time Snowplow event stream, with an optional warehouse backfill
* **Warehouse**: pre-calculated values in a warehouse table that you sync to the Profiles Store

</TabItem>
<TabItem value="sdk" label="Python SDK">

* **`StreamAttributeGroup`**: calculates attributes from the real-time event stream, with an optional backfill
* **`ExternalBatchAttributeGroup`**: syncs pre-calculated values from an existing warehouse table to the Profiles Store

</TabItem>
</Tabs>

With a stream source, Signals calculates attributes from events in your real-time stream. Check out the [quickstart tutorial](/docs/signals/get-started/quickstart-tutorial/index.md) for a step-by-step guide.

With a warehouse source, Signals doesn't calculate attributes. The batch engine syncs existing, pre-calculated warehouse values to your Profiles Store. Warehouse attribute groups don't use attribute definitions, so skip the [Add attributes](#add-attributes) step. See [Sync warehouse tables](/docs/signals/attributes/warehouse-config/index.md) for the configuration.

#### Backfill attributes

Stream attribute groups only calculate attributes from the moment they are published. If you want to include historical data, enable backfill when creating the group.

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

:::note[Warehouse connection]
A warehouse connection is required to use the backfill option. Snowflake, BigQuery, and Databricks are supported.
:::

Enable **Backfill attributes** when creating the group. A date picker appears — select the date from which Signals should backfill attribute values from your Snowplow `atomic` events table. On publish, Signals backfills all events from that date up to the publish timestamp using your warehouse, based on the `load_tstamp` column.

Backfill operates within a defined period: from your selected start date to the publish timestamp. This can take some time depending on data volume. The streaming engine starts immediately on publish and processes all new events in real time. Once backfill completes its defined period, only the streaming engine is active. You can monitor progress with the status bar in Snowplow Console.

![Stream attribute group with Backfill attributes toggle enabled and date picker shown](../../images/attribute-group-stream-backfill.png)

</TabItem>
<TabItem value="sdk" label="Python SDK">

Set `backfill_since_tstamp` on your `StreamAttributeGroup` to specify the earliest date to backfill from. This date is matched against the `load_tstamp` column of your Snowplow `atomic` events table, the time each event was loaded into your warehouse.

```python
from datetime import datetime, timezone
from snowplow_signals import StreamAttributeGroup, domain_userid

# page_view_count: the attribute from Add attributes

my_attribute_group = StreamAttributeGroup(
    name="my_attribute_group",
    version=1,
    attribute_key=domain_userid,
    owner="user@company.com",
    attributes=[page_view_count],
    backfill_since_tstamp=datetime(2025, 1, 1, tzinfo=timezone.utc),
)
```

</TabItem>
</Tabs>

Attributes with the same definition and attribute key share their values, even in different attribute groups. If you backfill an attribute in one group, the same attribute in your other published groups includes the backfilled history too. The definition covers the events, property, criteria, aggregation, type, period, and TTL, but not the attribute's name or the backfill start date. To keep the values separate, set a different TTL.

Attribute groups keyed on `snowplow_id` can't use backfill.

### Add attributes

For a stream attribute group, define the [attributes](/docs/signals/attributes/attributes/index.md) you want to calculate from your event stream. Each attribute sets an aggregation, and optionally the events and the property to calculate it from. This example counts page views and button clicks per session.

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

Open your attribute group and use the attribute configuration interface to fill in the fields. The time period and criteria settings are within **More options**.

![Attribute configuration interface showing name, event filter, and aggregation options](../../images/attribute-group-attributes.png)

</TabItem>
<TabItem value="sdk" label="Python SDK">

Use a `StreamAttributeGroup` to calculate attributes from the real-time event stream.

```python
from snowplow_signals import Attribute, Event, StreamAttributeGroup, domain_sessionid

# Attributes are defined separately: see Configure attributes
page_view_count = Attribute(
    name="page_view_count",
    type="int32",
    events=[
        Event(vendor="com.snowplowanalytics.snowplow", name="page_view", version="1-0-0")
    ],
    aggregation="counter",
)
button_click_counter = Attribute(
    name="button_click_counter",
    type="int32",
    events=[
        Event(vendor="com.snowplowanalytics.snowplow", name="button_click", version="1-0-0")
    ],
    aggregation="counter",
)

my_attribute_group = StreamAttributeGroup(
    name="my_attribute_group",
    version=1,
    attribute_key=domain_sessionid,
    owner="user@company.com",
    attributes=[
        page_view_count,
        button_click_counter,
    ],
)
```

</TabItem>
</Tabs>

For every aggregation, event filter, property, period, and criteria option, see [Configure attributes](/docs/signals/attributes/attributes/index.md).

### Set attribute lifetimes and other options

For stream attribute groups, data retention is controlled by the [period](/docs/signals/attributes/attributes/index.md#set-the-period) configured on each attribute. Attributes with a rolling period keep their data for the length of the period. Attributes with a **Lifetime** period use a configurable TTL (time-to-live) to control how long stale values persist. If neither the attribute nor the stream attribute group sets a TTL, the default is 7 days. To see how these settings affect memory, see [How attributes are stored](/docs/signals/concepts/index.md#how-attributes-are-stored).

For warehouse attribute groups, TTL is configured at the group level. The default is 365 days.

When an attribute has not been updated for its defined TTL, its value is deleted: fetching it will return a `None` value. If Signals then processes a new event that updates the attribute, or syncs new data from the warehouse, the expiration timer is reset.

For warehouse attribute groups, a field that stops updating can outlast its TTL while Signals still syncs other fields from the same table. See [Change a published warehouse attribute group](/docs/signals/attributes/warehouse-config/index.md#change-a-published-warehouse-attribute-group).

Choose a TTL based on how long your application uses the value after the profile's last event:

* Attributes keyed on `domain_sessionid`: a session ends after a period of inactivity, so a TTL of a few hours is usually enough
* Attributes for returning visitors, keyed on `domain_userid` or `snowplow_id`: match the TTL to how far back you personalize. If you only personalize for people who visited in the last 30 days, a 30-day TTL drops everyone else.
* `time_since_first` attributes: the value restarts when the key expires, so a profile that's inactive for longer than the TTL counts as new when it returns. Pick a TTL longer than the gap you need to measure.

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

Configure a TTL when creating or updating a warehouse attribute group.

![Attribute group TTL configuration field](../../images/ttl.png)

</TabItem>
<TabItem value="sdk" label="Python SDK">

Set `ttl` on your attribute group using a `timedelta`:

```python
from datetime import timedelta
from snowplow_signals import StreamAttributeGroup, user_id

# page_view_count and session_duration: attributes you have defined (see Configure attributes)

stream_attribute_group = StreamAttributeGroup(
    name="comprehensive_stream_attribute_group",
    version=2,
    attribute_key=user_id,
    owner="data-team@company.com",
    attributes=[page_view_count, session_duration],
    ttl=timedelta(days=90),
)
```

</TabItem>
</Tabs>

#### Attribute group options

In Console, you set the attribute group options in the attribute group form, as described in [Choose a data source](#choose-a-data-source) and [Backfill attributes](#backfill-attributes). With the Python SDK, `StreamAttributeGroup` accepts these arguments:

| Argument | Description | Type | Default | Required? |
| --- | --- | --- | --- | --- |
| `name` | The name of the attribute group | `string` | | ✅ |
| `version` | The version of the attribute group | `int` | 1 | ❌ |
| `attribute_key` | The attribute key associated with the attribute group | `AttributeKey` | | ✅ |
| `owner` | The owner of the attribute group | `Email` | | ✅ |
| `description` | A description of the attribute group | `string` | | ❌ |
| `ttl` | Time-to-live for attributes in the Profiles Store | `timedelta` | | ❌ |
| `attributes` | List of attributes to calculate | list of `Attribute` | | ✅ |
| `formula_attributes` | List of [formula attributes](/docs/signals/attributes/attributes/formula-reference/index.md) to calculate when the group is read | list of `FormulaAttribute` | | ❌ |
| `online` | Calculate attributes (`True`) or not (`False`) | `bool` | `True` | ❌ |
| `backfill_since_tstamp` | How far in time to backfill from | `datetime` | | ❌ |

Use the `online` property to control whether Signals should actively compute the attributes, or just register the configuration. If you only want to publish the attribute group definitions without calculating attribute values yet, set `online=False`.

For the `ExternalBatchAttributeGroup` arguments, see [Sync warehouse tables](/docs/signals/attributes/warehouse-config/index.md).

### Add formula attributes

This step is optional. A formula attribute calculates a value from other attributes or fields in the same attribute group, such as a ratio, a difference, or a true/false check. Signals works it out each time the group is read, from the values the other attributes have at that moment. For example:

* A ratio: `button_click_counter / page_view_count`
* A difference with a minimum of zero: `MAX(carts_created - purchases, 0)`
* A true/false check: `carts_abandoned > 0 AND purchases = 0`
* A comparison with a text value: `plan = 'gold'`

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

Open the attribute group, go to **Formula attributes**, and click **Add formula attribute**. Enter a **Name** and a **Formula**, and optionally a **Fallback value** and a **Description**. Console checks the formula as you type and shows its result type.

![Formula attributes section of an attribute group, with a cart abandonment rate formula and a Decimal result type](../../images/formula-attributes-console.png)

Click **Formula help** for examples of each kind of formula.

</TabItem>
<TabItem value="sdk" label="Python SDK">

Add `FormulaAttribute` objects to the group's `formula_attributes`:

```python
from snowplow_signals import FormulaAttribute, StreamAttributeGroup, domain_sessionid

# page_view_count and button_click_counter: the attributes from Add attributes
my_attribute_group = StreamAttributeGroup(
    name="my_attribute_group",
    version=1,
    attribute_key=domain_sessionid,
    owner="user@company.com",
    attributes=[
        page_view_count,
        button_click_counter,
    ],
    formula_attributes=[
        FormulaAttribute(
            name="clicks_per_page_view",
            expression="button_click_counter / page_view_count",
            default_value=0,
            description="Button clicks per page view in the session",
        ),
    ],
)
```

</TabItem>
</Tabs>

The fallback value is returned when the formula has no result, for example when it divides by zero or when none of the formula's attributes has a value yet. Formula attributes are published and versioned with their group, and your application [retrieves them](/docs/signals/applications/retrieve-attributes/index.md) under their names like any other attribute. For a session with a `page_view_count` of `4` and a `button_click_counter` of `1`, `clicks_per_page_view` is `0.25`.

For every field, operator, and function, and how a formula handles missing values, see the [formula attributes reference](/docs/signals/attributes/attributes/formula-reference/index.md).

### Test attribute definitions

After defining one or more [attributes](/docs/signals/attributes/attributes/index.md) for stream attribute groups, you can test the configuration before publishing. This outputs a table of attributes calculated from your `atomic` events table, using a random subset of events from the last hour. The table doesn't include formula attributes: check those after publishing.

:::note[Warehouse connection]
A warehouse connection is required to test attribute definitions. Without one, publish the attribute group and use the [Snowplow Inspector](/docs/testing/snowplow-inspector/signals-integration/index.md) to watch the attribute values update as you generate events. The events must carry the identifiers your attribute key uses, such as `domain_userid`.
:::

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

Click the **Run preview** button in the bottom right corner.

![Run preview button in the bottom right corner of the attribute group editor](../../images/run-preview.png)

</TabItem>
<TabItem value="sdk" label="Python SDK">

Use the `test()` method.

```python
import os
from snowplow_signals import Signals

sp_signals = Signals(
    api_url=os.environ["SIGNALS_API_URL"],
    api_key=os.environ["SNOWPLOW_API_KEY"],
    api_key_id=os.environ["SNOWPLOW_API_KEY_ID"],
    org_id=os.environ["SNOWPLOW_ORG_ID"],
)

# my_attribute_group: the group from Add attributes
test_data = sp_signals.test(
    attribute_group=my_attribute_group,
    app_ids=["website"]
)
```

To inspect an existing attribute group's definition, use `get_attribute_group()`:

```python
# sp_signals: the client from the previous block
attribute_definitions = sp_signals.get_attribute_group(
    name="my_attribute_group",
    version=1,
)
print(attribute_definitions)
```

| Argument | Description | Type | Required? |
| --- | --- | --- | --- |
| `name` | The name of the attribute group | `string` | ✅ |
| `version` | The attribute group version | `int` | ❌ |

If you don't specify a version, Signals retrieves the latest version.

</TabItem>
</Tabs>

### Publish attribute groups

Publish the attribute group to start calculating attributes or syncing tables, then check the values.

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

Click **Create attribute group** to save it as a draft.

![Draft attribute group page showing Edit and Publish buttons](../../images/attribute-group-draft.png)

Click **Edit** to make changes. To send the configuration to your Signals infrastructure, click **Publish**. This allows Signals to start calculating attributes or syncing tables, and populating the Profiles Store.

![Published attribute group page showing active status and management options](../../images/attribute-group-published.png)

</TabItem>
<TabItem value="sdk" label="Python SDK">

Use `publish()` to register attribute groups with Signals.

```python
import os
from snowplow_signals import Signals

sp_signals = Signals(
    api_url=os.environ["SIGNALS_API_URL"],
    api_key=os.environ["SNOWPLOW_API_KEY"],
    api_key_id=os.environ["SNOWPLOW_API_KEY_ID"],
    org_id=os.environ["SNOWPLOW_ORG_ID"],
)

# my_attribute_group and my_other_attribute_group: groups defined earlier
sp_signals.publish([
    my_attribute_group,
    my_other_attribute_group,
])
```

</TabItem>
</Tabs>

Once published, Signals starts calculating attribute values and storing them in the Profiles Store. To check that the attribute group works:

* [Retrieve the attributes](/docs/signals/applications/retrieve-attributes/index.md) for a known attribute key ID, such as your own `domain_sessionid`, and check the values. Applications typically read attributes through a [service](/docs/signals/applications/services/index.md).
* Without a warehouse connection, watch the values update in the [Snowplow Inspector](/docs/testing/snowplow-inspector/signals-integration/index.md) as you generate events.
* For a stream attribute group with backfill, the attribute group's details page in Console shows a **Backfill in progress** status bar until the historical values have synced.

To change a published attribute group, or to unpublish or delete it, see [Publish and manage Signals configuration](/docs/signals/publish/index.md).

</Steps>

## Troubleshooting

These errors come from the Signals API, so you see them with the Python SDK or the API.

* `This functionality is not available because there is no destination connection set up.`: Signals has no warehouse connection. Testing attribute definitions, backfill, and warehouse attribute groups need one. Add a warehouse connection, as described in [Set up Signals](/docs/signals/setup/index.md), or publish without backfill and check the values in the [Snowplow Inspector](/docs/testing/snowplow-inspector/signals-integration/index.md).
* `Attribute groups keyed on snowplow_id can only be stream groups for now: external batch and backfill are not supported yet.`: the attribute group uses the `snowplow_id` key with a warehouse source or backfill. Remove `backfill_since_tstamp`, or choose a different [attribute key](/docs/signals/attributes/attribute-keys/index.md).
* `Attribute key '<name>' does not exist`: the attribute group refers to a custom attribute key that isn't in Signals. Create the key first, or pass the `AttributeKey` to `publish()` in the same list as the attribute group.
* `Cannot update published attribute group`: the version you're publishing is already published, and Signals doesn't change a published version. Increment `version`, as described in [Publish and manage Signals configuration](/docs/signals/publish/index.md#publish-a-new-version).
