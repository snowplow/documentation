---
title: "Snowplow dbt Ecommerce 1.1.0"
description: "The Ecommerce base events model filters out unrelated events before deduplication or entity joins, depending on the warehouse."
date: "2026-12-01"
category:
  - "Release notes"
components:
  - "Data models"
---

The Ecommerce dbt package now filters on `snowplow__ecommerce_event_names` earlier in the base events model. On BigQuery, Snowflake, Databricks, and Spark, this reduces the number of events that need deduplication. On PostgreSQL and Redshift, it reduces the events passed to the entity joins. Event names still match case-insensitively, and all events in a session still contribute to its start and end times.

If two copies of the same `event_id` have different event names, BigQuery, Snowflake, Databricks, and Spark keep the earliest copy that matches the filter. PostgreSQL and Redshift select the winning copy first and keep it only if its name matches.

See the [Ecommerce upgrade guide](/docs/modeling-your-data/modeling-your-data-with-dbt/migration-guides/ecommerce/#upgrading-to-110) for dependency changes and guidance on custom macros.
