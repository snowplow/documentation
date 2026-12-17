---
title: "New in lakes: Snowflake Horizon Catalog, cross-cloud Iceberg loading, and table layouts"
sidebar_label: "Horizon Catalog, cross-cloud Iceberg, and table layouts"
description: "Load Iceberg tables to Snowflake through Horizon Catalog, load Iceberg tables to a different cloud from your pipeline, and choose how the Lake Loader lays out your events table."
keywords: ["lake loader", "iceberg", "snowflake horizon catalog", "databricks unity catalog", "cross-cloud", "table layout", "liquid clustering"]
date: "2026-12-02"
category:
  - "Product news"
components:
  - "Destinations"
---

The [Lake Loader](/docs/api-reference/loaders-storage-targets/lake-loader/) has new options for where and how it writes your events: Snowflake Horizon Catalog, cross-cloud Iceberg loading, and a choice of table layouts.

## Load to Snowflake through Horizon Catalog

You can now set up the Lake Loader in Console with Snowflake Horizon Catalog as its Iceberg REST catalog. The loader writes Iceberg tables to a Snowflake external volume and registers them in Horizon Catalog, so you can query them from Snowflake. Failed events are supported.

This replaces the Snowflake Open Catalog option, since new Open Catalog accounts are no longer available in Snowflake. Iceberg is an alternative to using the [Snowflake Streaming Loader](/docs/api-reference/loaders-storage-targets/snowflake-streaming-loader/).

## Load to Iceberg tables across clouds

For Iceberg with a REST catalog, the Lake Loader no longer requires your pipeline to be hosted in the same cloud as your data lake. For example, you can now load data from an AWS pipeline to an ADLS lake on Azure (cross-cloud data egress costs may apply).

In particular, Snowflake Horizon Catalog and Databricks Unity Catalog are now both available as Iceberg destinations across AWS, Azure, and GCP.

## Choose a table layout for your lake

From Lake Loader 0.16.0, you can choose how the loader lays out your events table:

* Partitioned by `event_name` (the default, unchanged)
* Partitioned by `app_id`, for queries that target specific source applications
* Liquid clustering on `load_tstamp` (Delta tables only), for models that read every event type over a recent time range

The loader sets the layout when it creates the table, so you choose it in Console when you create the loader, or with the `output.good.partitionColumn` setting if you self-host. Existing tables keep their current layout.

Snowplow recommends scheduling regular [lake maintenance jobs](/docs/api-reference/loaders-storage-targets/lake-loader/maintenance/) whichever layout and catalog you use.

To learn more, see:

* [Snowflake](/docs/destinations/warehouses-lakes/snowflake/)
* [Databricks](/docs/destinations/warehouses-lakes/databricks/)
* [Iceberg](/docs/destinations/warehouses-lakes/iceberg/)
* [Choose a table layout for your lake](/docs/api-reference/loaders-storage-targets/lake-loader/table-layout/)
