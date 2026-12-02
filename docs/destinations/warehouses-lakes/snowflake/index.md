---
title: "Load Snowplow data to Snowflake"
sidebar_label: "Snowflake"
sidebar_position: 10
description: "Send Snowplow data to Snowflake for analytics and data warehousing with automatic table management, schema evolution, and efficient data loading via Snowpipe or batch."
keywords: ["Snowflake", "data warehouse", "Snowpipe", "streaming loader", "batch loader", "Iceberg", "Horizon Catalog"]
content_type: integration
---

```mdx-code-block
import SetupInstructions from '../_setup-instructions.mdx';
import HowLoadingWorks from '../_how-loading-works.mdx';
import SingleTableFormat from '../_single-table-format.mdx';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
```

<IntegrationBadges id="snowflake" />

:::info[Cloud availability]

The Snowflake integration is available for Snowplow pipelines running on **AWS**, **Azure** and **GCP**.

:::

The Snowplow Snowflake integration allows you to load enriched event data (as well as [failed events](/docs/fundamentals/failed-events/index.md)) into your Snowflake warehouse for analytics, data modeling, and more.

There are two options for this integration:

| Integration                                                                                                                        |        AWS         |       Azure        |        GCP         | Failed events support |
| ---------------------------------------------------------------------------------------------------------------------------------- | :----------------: | :----------------: | :----------------: | :-------------------: |
| Direct, streaming ([Snowflake Streaming Loader](/docs/api-reference/loaders-storage-targets/snowflake-streaming-loader/index.md))  | :white_check_mark: | :white_check_mark: | :white_check_mark: |  :white_check_mark:   |
| Via Iceberg and Horizon Catalog ([Lake Loader](/docs/api-reference/loaders-storage-targets/lake-loader/index.md))                 | :white_check_mark: | :white_check_mark: | :white_check_mark: |  :white_check_mark:   |

## What you will need

Connecting to a destination always involves configuring cloud resources and granting permissions. It's a good idea to make sure you have sufficient priviliges before you begin the setup process.

:::tip

The list below is just a heads up. The Snowplow Console will guide you through the exact steps to set up the integration.

:::

Keep in mind that you will need to be able to do a few things.

<Tabs groupId="snowflake-integration" queryString>
<TabItem value="streaming-loader" label="Direct" default>

* Provide your Snowflake account locator URL, cloud provider and region
* Allow-list Snowplow IP addresses
* Generate a key pair for key-based authentication
* Specify the desired database and schema names, as well as a warehouse name
* Create a role with the following permissions:
  * `USAGE`, `OPERATE` on warehouse (for testing the connection and monitoring, e.g. as part of the [Data Quality Dashboard](/docs/monitoring/index.md#data-quality-dashboard))
  * `USAGE` on database
  * `ALL` privileges on the target schema

</TabItem>
<TabItem value="lake-loader-iceberg" label="Via Iceberg">

See [Iceberg](/docs/destinations/warehouses-lakes/iceberg/index.md?catalog=rest-snowflake).

</TabItem>
</Tabs>

## Getting started

<Tabs groupId="snowflake-integration" queryString>
<TabItem value="streaming-loader" label="Direct" default>

You can add a Snowflake destination through the Snowplow Console. (For self-hosted customers, please refer to the [Loader API reference](/docs/api-reference/loaders-storage-targets/snowflake-streaming-loader/index.md) instead.)

<SetupInstructions destinationName="Snowflake" connectionType="Snowflake" />

</TabItem>
<TabItem value="lake-loader-iceberg" label="Via Iceberg">

Follow the instructions for [Iceberg](/docs/destinations/warehouses-lakes/iceberg/index.md#getting-started), using Snowflake Horizon Catalog as the REST catalog.

</TabItem>
</Tabs>

## How loading works

<HowLoadingWorks/>

<Tabs groupId="snowflake-integration" queryString>
<TabItem value="streaming-loader" label="Direct" default>

For more details on the loading flow, see the [Snowflake Streaming Loader](/docs/api-reference/loaders-storage-targets/snowflake-streaming-loader/index.md) reference page, where you will find additional information and diagrams.

</TabItem>
<TabItem value="lake-loader-iceberg" label="Via Iceberg">

For more details on the loading flow, see the [Lake Loader](/docs/api-reference/loaders-storage-targets/lake-loader/index.md) reference page, where you will find additional information and diagrams.

</TabItem>
</Tabs>

## Snowplow data format in Snowflake

The column types for self-describing events and entities depend on the integration option.

<Tabs groupId="snowflake-integration" queryString>
<TabItem value="streaming-loader" label="Direct" default>

<SingleTableFormat eventType={<>a <code>VARIANT</code> object</>} entitiesType={<>a <code>VARIANT</code> array</>}/>

</TabItem>
<TabItem value="lake-loader-iceberg" label="Via Iceberg">

<SingleTableFormat eventType={<>a structured <code>OBJECT</code></>} entitiesType={<>a structured <code>ARRAY</code> of <code>OBJECT</code></>}/>

</TabItem>
</Tabs>

:::tip

Check this [guide on querying](/docs/destinations/warehouses-lakes/querying-data/index.md?warehouse=snowflake) Snowplow data.

:::
