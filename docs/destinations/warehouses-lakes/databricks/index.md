---
title: "Load Snowplow data to Databricks"
sidebar_label: "Databricks"
sidebar_position: 20
description: "Send Snowplow data to Databricks for analytics and data processing with Delta Lake tables, schema evolution, and lakehouse architecture support."
keywords: ["Databricks", "Delta Lake", "lakehouse", "data platform", "Apache Spark"]
content_type: integration
---

```mdx-code-block
import SetupInstructions from '../_setup-instructions.mdx';
import HowLoadingWorks from '../_how-loading-works.mdx';
import SingleTableFormat from '../_single-table-format.mdx';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
```

<IntegrationBadges id="databricks" />

:::info[Cloud availability]

The Databricks integration is available for Snowplow pipelines running on **AWS**, **Azure** and **GCP**.

:::

The Snowplow Databricks integration allows you to load enriched event data (as well as [failed events](/docs/fundamentals/failed-events/index.md)) into your Databricks environment for analytics, data modeling, and more.

Depending on the cloud provider for your Snowplow pipeline, there are different options for this integration:

| Integration                                                                                                                                  |        AWS          |        Azure        |         GCP         | Failed events support |
| -------------------------------------------------------------------------------------------------------------------------------------------- | :-----------------: | :-----------------: | :-----------------: | :-------------------: |
| Direct, batch-based ([RDB Loader](/docs/api-reference/loaders-storage-targets/snowplow-rdb-loader/index.md))                                 | :white_check_mark:  |         :x:         |         :x:         |          :x:          |
| Via Delta Lake ([Lake Loader](/docs/api-reference/loaders-storage-targets/lake-loader/index.md))                                             |        :x:¹         | :white_check_mark:² | :white_check_mark:² |  :white_check_mark:   |
| Via Iceberg³ ([Lake Loader](/docs/api-reference/loaders-storage-targets/lake-loader/index.md))                                               | :white_check_mark:  | :white_check_mark:  | :white_check_mark:  |  :white_check_mark:   |
| Streaming / Lakeflow ([Streaming Loader](/docs/api-reference/loaders-storage-targets/databricks-streaming-loader/index.md))                  | :white_check_mark:  | :white_check_mark:  | :white_check_mark:  |  :white_check_mark:   |

_¹ Delta+Databricks combination is currently not supported for AWS pipelines. The loader uses DynamoDB tables for mutually exclusive writes to S3, a feature of Delta. Databricks, however, does not support this (as of December 2026). This means that it’s not possible to alter the data via Databricks (e.g. to run `OPTIMIZE` or to delete PII)._

_² The lake must be in the same cloud as the pipeline._

_³ The pipeline and your Databricks workspace can be in different clouds. While this method uses the Unity Catalog Iceberg REST API, Databricks still creates a managed Delta table under the hood._

## What you will need

Connecting to a destination always involves configuring cloud resources and granting permissions. It's a good idea to make sure you have sufficient priviliges before you begin the setup process.

:::tip

The list below is just a heads up. The Snowplow Console will guide you through the exact steps to set up the integration.

:::

Keep in mind that you will need to be able to do a few things.

<Tabs groupId="databricks-integration" queryString>
<TabItem value="rdb-loader" label="Batch-based (AWS)" default>

* Provide a Databricks cluster along with its URL
* Specify the Unity catalog name and schema name
* Create an access token with the following permissions:
  * `USE CATALOG` on the catalog
  * `USE SCHEMA` and `CREATE TABLE` on the schema
  * `CAN USE` on the SQL warehouse

</TabItem>
<TabItem value="lake-loader-delta" label="Via Delta Lake (Azure, GCP)">

See [Delta Lake](/docs/destinations/warehouses-lakes/delta/index.md).

</TabItem>
<TabItem value="lake-loader-iceberg" label="Via Iceberg">

See [Iceberg](/docs/destinations/warehouses-lakes/iceberg/index.md?catalog=rest-databricks).

</TabItem>
<TabItem value="streaming-loader" label="Streaming">

* Create an S3 or GCS bucket or ADLS storage container, located in the same cloud and region as your Databricks instance
* Create a storage credential to allow Databricks to access the bucket or container
* Create an external location and a volume within Databricks pointing to the above
* Provide a Databricks SQL warehouse URL, Unity catalog name and schema name
* Create a service principal and grant the following permissions:
  * `USE CATALOG` on the catalog
  * `USE SCHEMA` and `CREATE TABLE` on the schema
  * `READ VOLUME` and `WRITE VOLUME` on the volume
  * `CAN USE` on the SQL warehouse (for testing the connection and monitoring, e.g. as part of the [Data Quality Dashboard](/docs/monitoring/index.md#data-quality-dashboard))

Note that Lakeflow features require a Premium Databricks account. You might also need Databricks metastore admin privileges for some of the steps.

</TabItem>
</Tabs>

## Getting started

You can add a Databricks destination through the Snowplow Console.

<Tabs groupId="databricks-integration" queryString>
<TabItem value="rdb-loader" label="Batch-based (AWS)" default>

(For self-hosted customers, please refer to the [Loader API reference](/docs/api-reference/loaders-storage-targets/snowplow-rdb-loader/index.md) instead.)

<SetupInstructions destinationName="Databricks" connectionType="Databricks" />

</TabItem>
<TabItem value="lake-loader-delta" label="Via Delta Lake (Azure, GCP)">

Follow the instructions for [Delta Lake](/docs/destinations/warehouses-lakes/delta/index.md#getting-started).

Then create an external table in Databricks pointing to the Delta Lake location.

</TabItem>
<TabItem value="lake-loader-iceberg" label="Via Iceberg">

Follow the instructions for [Iceberg](/docs/destinations/warehouses-lakes/iceberg/index.md#getting-started), using Databricks Unity Catalog as the REST catalog.

</TabItem>
<TabItem value="streaming-loader" label="Streaming">

(For self-hosted customers, please refer to the [Loader API reference](/docs/api-reference/loaders-storage-targets/databricks-streaming-loader/index.md) instead.)

<SetupInstructions destinationName="Databricks" connectionType="Databricks Streaming" />

Once the loader is up and running, click on the “...” button in the **Loaders** table and select **Databricks setup instructions**. Follow the outlined steps to create a Lakeflow pipeline within Databricks.

</TabItem>
</Tabs>

## How loading works

<HowLoadingWorks/>

<Tabs groupId="databricks-integration" queryString>
<TabItem value="rdb-loader" label="Batch-based (AWS)" default>

For more details on the loading flow, see the [RDB Loader](/docs/api-reference/loaders-storage-targets/snowplow-rdb-loader/index.md) reference page, where you will find additional information and diagrams.

</TabItem>
<TabItem value="lake-loader-delta" label="Via Delta Lake (Azure, GCP)">

For more details on the loading flow, see the [Lake Loader](/docs/api-reference/loaders-storage-targets/lake-loader/index.md) reference page, where you will find additional information and diagrams.

</TabItem>
<TabItem value="lake-loader-iceberg" label="Via Iceberg">

For more details on the loading flow, see the [Lake Loader](/docs/api-reference/loaders-storage-targets/lake-loader/index.md) reference page, where you will find additional information and diagrams.

</TabItem>
<TabItem value="streaming-loader" label="Streaming">

For more details on the loading flow, see the [Databricks Streaming Loader](/docs/api-reference/loaders-storage-targets/databricks-streaming-loader/index.md) reference page, where you will find additional information and diagrams.

</TabItem>
</Tabs>


## Snowplow data format in Databricks

<SingleTableFormat eventType={<code>STRUCT</code>} entitiesType={<><code>ARRAY</code> of <code>STRUCT</code></>}/>

:::tip

Check this [guide on querying](/docs/destinations/warehouses-lakes/querying-data/index.md?warehouse=databricks) Snowplow data.

:::
