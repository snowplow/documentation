---
title: "Sync warehouse tables to Signals"
sidebar_position: 30
sidebar_label: "Sync warehouse tables"
description: "Connect Signals to existing warehouse tables to sync pre-calculated attributes. Configure table details, timestamp fields, and field mappings using the Console or the Python SDK."
keywords: ["warehouse attributes", "batch source", "warehouse tables", "field mapping", "backfill", "timestamp sync", "ExternalBatchAttributeGroup"]
date: "2026-06-23"
content_type: how-to
pagination_next: signals/attributes/index
---

```mdx-code-block
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
```

To sync existing, pre-calculated attributes from your warehouse to Signals, configure an attribute group with a warehouse (batch) source. No additional modeling is required — the batch engine reads rows from your warehouse table at a fixed interval and sends them to the Profiles Store.

:::tip[Use stream attributes with backfill when possible]
If your source data comes from Snowplow events, consider using a stream attribute group with [backfill](/docs/signals/attributes/attribute-groups/index.md#backfill-attributes) enabled instead. It gives you real-time updates from your event stream alongside historical backfill, without needing to maintain a separate warehouse table. Attributes that are fetched from a warehouse are best suited for pre-calculated values from non-Snowplow sources, or tables that already exist independently of your event pipeline.
:::

## Before you begin

You need:
* Signals with a Snowflake, BigQuery, or Databricks warehouse connection. To add one, see [Set up Signals](/docs/signals/setup/index.md).
* Read access to the table you want to sync.
* A column in that table that records, in UTC, when each row was last written or updated, as described in [Configure a warehouse source](#configure-a-warehouse-source).

## Configure a warehouse source

The [attribute key](/docs/signals/attributes/attribute-keys/index.md) for the group must correspond to a column in the table that contains the key values. Warehouse attribute groups can't use the built-in `snowplow_id` key. To calculate attributes per person, use a stream attribute group, as described in [Calculate attributes per person with identity resolution](/docs/signals/attributes/identity-resolution/index.md).

The batch engine uses a last-modified timestamp column as the change-watermark for incremental syncs. The column must reflect when a row was last written or updated in the table, for example a `load_tstamp` or `updated_at` column populated by your ETL process on every write. The column must be in UTC. A column in local time causes rows to be silently matched against the wrong sync window, with no error raised. If multiple rows exist for the same attribute key within a sync period, the engine uses the row with the latest timestamp.

:::warning[Use a last-modified timestamp]
Don't use a business or event timestamp that doesn't change when a row is reloaded or updated. The batch engine won't be able to tell the row has changed, and the data may be missed.
:::

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

When creating an attribute group, select **Warehouse** as the data source.

![Create attribute group form showing where to select the Warehouse data source in Snowplow Console](../../images/warehouse.png)

### Provide the basic configuration

Select the **Attribute key** you have data for.

Set the **TTL** to control how long the data persists in the Profiles Store.

Updates run hourly by default. Use the **Sync frequency** selector to sync less often (6h, 12h, or 24h).

You must also specify a **Backfill start date**: the earliest date from which Signals should read rows on the first sync.

![Create attribute group form showing where to add basic warehouse configuration in Snowplow Console](../../images/warehouse-config.png)

### Define which fields to sync

Select which **Table** to sync from.

Choose the **Modified date** column: the last-modified timestamp column, in UTC.

Finally, select which **Table fields** you want to send to Signals.

![Warehouse source configuration showing warehouse table and field mapping options](../../images/attribute-group-warehouse-fields.png)

</TabItem>
<TabItem value="sdk" label="Python SDK">

Start by configuring which table to sync by specifying a `BatchSource` object.

```python
from snowplow_signals import BatchSource

data_source = BatchSource(
    name="ecommerce_transaction_interactions_source",
    database="SNOWPLOW_DEV1",
    schema="SIGNALS",
    table="SNOWPLOW_ECOMMERCE_TRANSACTION_INTERACTIONS_FEATURES",
    timestamp_field="UPDATED_AT",
    owner="user@company.com",
)
```

This table lists all available arguments for a `BatchSource`:

| Argument | Description | Type | Required? |
| --- | --- | --- | --- |
| `name` | The name of the source | `string` | ✅ |
| `description` | A description of the source | `string` | ❌ |
| `database` | The database where the attributes are stored | `string` | ✅ |
| `schema` | The schema for the table of interest | `string` | ✅ |
| `table` | The table where the attributes are stored | `string` | ✅ |
| `timestamp_field` | Primary timestamp of the attribute value, indicating data freshness | `string` | ✅ |
| `owner` | The owner of the source | `string` | ❌ |

Set `timestamp_field` to the last-modified timestamp column, in UTC.

Then use `ExternalBatchAttributeGroup` to define which source table and fields to use. Instead of `attributes`, this class uses `fields` — abstractions over the warehouse columns.

You must set `backfill_since_tstamp` to tell the batch engine the earliest timestamp from which to read rows on the first sync. Without this, no historical data will be loaded.

This example uses the built-in `domain_userid` key, so the table must have a `domain_userid` column. To key on a different column, [define a custom attribute key](/docs/signals/attributes/attribute-keys/index.md#custom-attribute-keys) with `external_column` set to the column name.

```python
from datetime import datetime, timedelta, timezone
from snowplow_signals import ExternalBatchAttributeGroup, domain_userid, Field

# data_source: the BatchSource from the previous block

attribute_group = ExternalBatchAttributeGroup(
    name="ecommerce_transaction_interactions_attributes",
    version=1,
    attribute_key=domain_userid,
    owner="user@company.com",
    batch_source=data_source,
    backfill_since_tstamp=datetime(2026, 6, 1, tzinfo=timezone.utc),
    refresh_rate=timedelta(hours=6),
    fields=[
        Field(name="TOTAL_TRANSACTIONS", type="int64"),
        Field(name="TOTAL_REVENUE", type="double"),
        Field(name="AVG_TRANSACTION_REVENUE", type="double"),
    ],
)
```

This table lists all available arguments for `ExternalBatchAttributeGroup`:

| Argument | Description | Type | Required? |
| --- | --- | --- | --- |
| `name` | The name of the attribute group | `string` | ✅ |
| `version` | The version of the attribute group | `int` | ✅ |
| `attribute_key` | The key used to identify profiles. Its name must match a column in the source table | `AttributeKey` | ✅ |
| `batch_source` | The `BatchSource` defining the warehouse table to sync from | `BatchSource` | ✅ |
| `backfill_since_tstamp` | The earliest timestamp from which to read rows on the first sync. Accepts tz-aware or naive UTC `datetime`; tz-aware is recommended. | `datetime` | ✅ |
| `refresh_rate` | How frequently the attribute group should be synced (e.g. `timedelta(hours=1)`, `timedelta(hours=6)`, `timedelta(days=1)`). Defaults to hourly. | `timedelta` | ❌ |
| `fields` | The list of `Field` objects defining which columns to sync | `list` | ✅ |
| `formula_attributes` | The list of [`FormulaAttribute`](/docs/signals/attributes/attributes/formula-reference/index.md) objects to calculate from the fields when the group is read | `list` | ❌ |
| `description` | A description of the attribute group | `string` | ❌ |
| `owner` | The owner of the attribute group | `string` | ❌ |

This table lists all available arguments for a `Field`:

| Argument | Description | Type | Required? |
| --- | --- | --- | --- |
| `name` | The name of the field | `string` | ✅ |
| `description` | A description of the field | `string` | ❌ |
| `type` | The type of the field | one of: `bytes`, `string`, `int32`, `int64`, `double`, `float`, `bool`, `unix_timestamp`, `bytes_list`, `string_list`, `int32_list`, `int64_list`, `double_list`, `float_list`, `bool_list`, `unix_timestamp_list` | ✅ |

</TabItem>
</Tabs>

## Publish and retrieve

Signals starts syncing the table once you publish the attribute group. In Console, click **Publish** on the attribute group. With the Python SDK, use `publish()`, as described in [Publish attribute groups](/docs/signals/attributes/attribute-groups/index.md#publish-attribute-groups):

```python
# sp_signals: the client from Connect to Signals
sp_signals.publish([attribute_group])
```

To read the synced values in your application, add the attribute group to a [service](/docs/signals/applications/services/index.md), then [retrieve the attributes](/docs/signals/applications/retrieve-attributes/index.md).

## Change a published warehouse attribute group

To change a published warehouse attribute group, [publish a new version](/docs/signals/publish/index.md#publish-a-new-version). Attribute groups, and versions of the same group, share the stored values of a field when they read the same column, with the same type, from the same table, and have the same attribute key, timestamp column, and TTL.

What you change decides what Signals syncs again:

| Change in the new version | What Signals does |
| --- | --- |
| Add a field | Backfills the new field only. The other fields keep their values. |
| Change a field's type | Backfills that field only, as a new field. |
| Remove a field | Stops syncing the field once no published version uses it. Its stored values can stay until you purge them, as described in [Remove a field](#remove-a-field). |
| Change the table, timestamp column, attribute key, or TTL | Stores every field separately from the old version, and backfills them all. |

The first new version of a warehouse attribute group that you created before Signals stored fields from the same table together backfills every field, even if you don't change any of them. The Profiles Store holds both copies until you purge the old version's data or it expires, so check how much memory is available before you publish.

### Remove a field

For each profile, Signals stores the fields that share a table, attribute key, timestamp column, and TTL together, and they expire together. Each sync that updates one of them resets the expiry timer for all of them. This affects fields that Signals no longer updates:

* A field you removed keeps its last value for as long as a published attribute group still syncs other fields stored with it. To delete the values, unpublish every version that has the field, then [purge the stored data](/docs/signals/publish/index.md#purge-an-attribute-group-versions-stored-data) of those versions.
* A field whose column becomes `NULL` in the warehouse also keeps its last value while the profile's other fields sync. Signals skips `NULL` values. To clear a value, write a replacement such as an empty string or `0` to the column.

:::warning[Purge fields that contain personal data]
If you remove a field because it contains personal data, purge it. Don't rely on the TTL to delete it.
:::

### Change how a column is calculated

Publishing a new version doesn't recalculate or sync existing values again when the column names stay the same. If the process that writes your table updates the timestamp column each time it rewrites a row, Signals picks up the new values at the next sync, and you don't need a new version.

If the rewritten rows keep their old timestamps, or you change how the timestamp column itself is calculated, Signals can miss them. It doesn't read sync periods again once it has completed them, and it keeps the stored value with the latest timestamp. To sync the table from the start, do one of the following:

* Write the new values, or the new timestamp, to a column with a different name, and use that column in a new version. The old version keeps serving its values while the new one backfills.
* Unpublish every version that uses the fields, purge their stored data, and publish again. Until the backfill finishes, the fields have no values.

To understand why the same definition runs in both the streaming and batch engines, see [Signals vs a feature store](https://signals.snowplow.io/evaluate/feature-stores?utm_source=docs.snowplow.io&utm_medium=referral) on the Signals site.
