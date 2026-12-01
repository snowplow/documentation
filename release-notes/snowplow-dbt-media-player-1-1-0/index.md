---
title: "Snowplow dbt Media Player 1.1.0 released"
description: "Media Player filters the events it needs earlier in each incremental run."
date: "2026-12-01"
category:
  - "Release notes"
components:
  - "Data models"
---

[Media Player 1.1.0](https://github.com/snowplow/dbt-snowplow-media-player/releases/tag/1.1.0) filters media events earlier in each incremental run. On Snowflake, BigQuery, Databricks, and Spark, the base model selects events by name or media vendor before deduplication. When media events make up a small share of your traffic, this can reduce the number of rows the warehouse needs to sort.

The package continues to use your existing `snowplow__media_event_names` configuration and picks up events from the `com.snowplowanalytics.snowplow.media` vendor automatically.

See the [Media Player migration guide](/docs/modeling-your-data/modeling-your-data-with-dbt/migration-guides/media-player/index.md#upgrading-to-110) for upgrade instructions.
