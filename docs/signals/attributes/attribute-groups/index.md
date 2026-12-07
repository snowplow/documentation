---
title: "Define attribute groups"
sidebar_position: 1
sidebar_label: "Attribute groups"
description: "Define attribute groups to calculate behavioral data from real-time event streams or sync pre-calculated warehouse tables. Configure attributes, attribute keys, TTL lifetimes, and test definitions before publishing."
keywords: ["attribute groups", "stream attributes", "warehouse attributes", "attribute keys", "ttl", "backfill", "python sdk attribute groups", "stream attribute group"]
content_type: how-to
---

```mdx-code-block
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
```

Define the behavior you want to capture in [attribute groups](/docs/signals/concepts/index.md#attribute-groups). Choose whether to calculate attributes from your event stream or sync pre-calculated values from your warehouse.

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

To create an attribute group, go to **Signals** > **Attribute groups** in Snowplow Console and follow the instructions.

![Create attribute group form with name, description, data source, and owner fields](../../images/attribute-group-create.png)

The first step is to specify:
* A unique name
* An optional description
* The email address of the primary owner or maintainer
* Which data source you want to use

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

## Define the attribute group

An attribute group definition has several parts, described in this section. The most important choice is the data source, which determines how attributes are calculated and which options are available.

### Data source

There are two [sources](/docs/signals/concepts/index.md#choose-a-data-source) to choose from:

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

* **Stream**: real-time Snowplow event stream, with an optional warehouse backfill
* **Warehouse**: pre-calculated values in a warehouse table that you sync to the Profiles Store

</TabItem>
<TabItem value="sdk" label="Python SDK">

* **`StreamAttributeGroup`**: calculates attributes from the real-time event stream, with an optional backfill
* **`ExternalBatchAttributeGroup`**: syncs pre-calculated values from an existing warehouse table to the Profiles Store

</TabItem>
</Tabs>

Attribute groups are configured differently based on the data source.

### Stream

Signals calculates attributes from events in your real-time stream. Check out the [quickstart tutorial](/docs/signals/get-started/quickstart-tutorial/index.md) for a step-by-step guide.

You'll need to define the [attributes](/docs/signals/attributes/attributes/index.md) you want to calculate from your event stream.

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

# page_view_count: the attribute from Define the attribute group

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

### Warehouse

Attribute groups with a warehouse source don't require attribute definition, as no calculation is performed. This source type syncs existing, pre-calculated warehouse values to your Profiles Store using the batch engine.

See [Sync warehouse tables](/docs/signals/attributes/warehouse-config/index.md) for full configuration details.

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

Provide the warehouse and table details, and select which fields you want to send to Signals.

![Warehouse source configuration showing warehouse table and field mapping options](../../images/attribute-group-warehouse-fields.png)

</TabItem>
<TabItem value="sdk" label="Python SDK">

Use `ExternalBatchAttributeGroup` instead of `StreamAttributeGroup`. See [Sync warehouse tables](/docs/signals/attributes/warehouse-config/index.md) for the full SDK reference.

</TabItem>
</Tabs>

### Attribute group options

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

Configure the attribute group fields from [Define the attribute group](#define-the-attribute-group). For backfill, see [Backfill attributes](#backfill-attributes).

</TabItem>
<TabItem value="sdk" label="Python SDK">

This table lists all available arguments for `StreamAttributeGroup`:

| Argument | Description | Type | Default | Required? |
| --- | --- | --- | --- | --- |
| `name` | The name of the attribute group | `string` | | ✅ |
| `version` | The version of the attribute group | `int` | 1 | ❌ |
| `attribute_key` | The attribute key associated with the attribute group | `AttributeKey` | | ✅ |
| `owner` | The owner of the attribute group | `Email` | | ✅ |
| `description` | A description of the attribute group | `string` | | ❌ |
| `ttl` | Time-to-live for attributes in the Profiles Store | `timedelta` | | ❌ |
| `attributes` | List of attributes to calculate | list of `Attribute` | | ✅ |
| `online` | Calculate attributes (`True`) or not (`False`) | `bool` | `True` | ❌ |
| `backfill_since_tstamp` | How far in time to backfill from | `datetime` | | ❌ |

Use the `online` property to control whether Signals should actively compute the attributes, or just register the configuration. If you only want to publish the attribute group definitions without calculating attribute values yet, set `online=False`.

</TabItem>
</Tabs>

### Attribute keys

All attribute groups need an [attribute key](/docs/signals/concepts/index.md#attribute-keys). See [Attribute keys](/docs/signals/attributes/attribute-keys/index.md) for details on using built-in keys and creating custom ones.

### Attribute lifetimes

For stream attribute groups, data retention is controlled by the [period](/docs/signals/attributes/attributes/index.md#set-the-period) configured on each attribute. Attributes with a rolling period keep their data for the length of the period. Attributes with a **Lifetime** period use a configurable TTL (time-to-live) to control how long stale values persist. If neither the attribute nor the stream attribute group sets a TTL, the default is 7 days. To see how these settings affect memory, see [How attributes are stored](/docs/signals/concepts/index.md#how-attributes-are-stored).

For warehouse attribute groups, TTL is configured at the group level. The default is 365 days.

When an attribute has not been updated for its defined TTL, its value is deleted: fetching it will return a `None` value. If Signals then processes a new event that updates the attribute, or syncs new data from the warehouse, the expiration timer is reset.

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

## Test attribute definitions

After defining one or more [attributes](/docs/signals/attributes/attributes/index.md) for stream attribute groups, you can test the configuration before publishing. This outputs a table of attributes calculated from your `atomic` events table, using a random subset of events from the last hour.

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

# my_attribute_group: the group from Define the attribute group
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

## Publish attribute groups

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

Once published, Signals starts calculating attribute values and storing them in the Profiles Store. To use them, [retrieve the attributes in your application](/docs/signals/applications/retrieve-attributes/index.md), typically via a [service](/docs/signals/applications/services/index.md).

## Versioning

Attribute groups are versioned, which allows you to iterate on definitions without breaking downstream processes. You'll select specific attribute group versions when you define [services](/docs/signals/applications/services/index.md).

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

All attribute groups start as `v1`. If you make changes to the definition, the version is automatically incremented when you edit and republish.

</TabItem>
<TabItem value="sdk" label="Python SDK">

Use `version=1` for the first version. After publishing, if you want to change the definition, increment the version number manually.

</TabItem>
</Tabs>

## Delete an attribute group

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

To unpublish or delete an attribute group, click the `⋮` button on the group details page.

![Attribute group management menu showing Edit, Unpublish, and Delete options](../../images/attribute-group-edit-delete.png)

Unpublishing is version specific. It stops Signals from calculating attributes for that version, but existing attribute values remain in your Profiles Store. You can republish it later if needed.

Choose **Delete** to permanently delete all versions of the attribute group. Deleting doesn't remove attribute values from your Profiles Store: they stay until their TTL or period passes, then expire.

If the attribute group version is used by a [service](/docs/signals/concepts/index.md#services), you'll need to update the service definition before unpublishing or deleting.

If the attribute group version is used by a published [intervention](/docs/signals/concepts/index.md#interventions), deleting or unpublishing it will unpublish the intervention.

If the attribute group version is used by any version of a [predictive attribute](/docs/signals/predictive-attributes/index.md), published or not, you can't delete it. You also can't unpublish it while that predictive attribute is published.

</TabItem>
<TabItem value="sdk" label="Python SDK">

Use `unpublish()` to stop active calculation without losing the attribute group definition. You can republish it later if needed.

Use `delete()` to permanently remove all versions of the attribute group. Its attribute values stay in the Profiles Store until they expire. You must unpublish before deleting.

If any version of a [predictive attribute](/docs/signals/predictive-attributes/index.md) uses the attribute group version, published or not, you can't delete it. You also can't unpublish it while that predictive attribute is published.

```python
# sp_signals and my_attribute_group: from Publish attribute groups

# Unpublish
sp_signals.unpublish([my_attribute_group])

# Delete permanently (must unpublish first)
sp_signals.delete([my_attribute_group])
```

</TabItem>
</Tabs>
