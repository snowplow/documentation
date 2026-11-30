---
title: "Snowplow dbt Utils 1.1.0"
sidebar_label: "dbt Utils 1.1.0"
description: "Filter session events by name or vendor and deduplicate timestamp-based events on Apache Spark."
keywords: ["dbt Utils", "session event filter", "Spark deduplication"]
date: "2026-11-30"
category:
  - "Release notes"
components:
  - "Data models"
---

The Snowplow Utils dbt package adds an optional `event_filter` argument to `base_create_snowplow_events_this_run`. For example, `event_filter={'event_names': ['link_click'], 'event_vendor': 'com.example.media'}` includes link clicks from any vendor and every event from `com.example.media`. Matching is case-insensitive. Session start and end times still come from the session lifecycle manifest.

When two copies of an event have the same `event_id` but different event types, PostgreSQL and Redshift apply the filter to the original winning row. BigQuery, Snowflake, Databricks, and Spark keep the earliest copy that matches the filter. This release also fixes timestamp-based event deduplication on Apache Spark.

If your project overrides the session events macro, follow the [Utils migration guide](/docs/modeling-your-data/modeling-your-data-with-dbt/migration-guides/utils/#upgrading-to-110) before upgrading a model that uses the filter. See the [1.1.0 release on GitHub](https://github.com/snowplow/dbt-snowplow-utils/releases/tag/1.1.0) for the full changelog.
