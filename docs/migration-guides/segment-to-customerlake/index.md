---
title: "Migrate from Segment to Snowplow and Databricks CustomerLake"
sidebar_label: "Segment to Snowplow and CustomerLake"
sidebar_position: 0.5
description: "For Segment customers moving to Databricks CustomerLake: replace Segment data collection with Snowplow, load customer data into Databricks in real time, then build and activate audiences in CustomerLake."
keywords: ["Segment", "Databricks", "CustomerLake", "migration", "parallel run", "existing analytics adapter"]
date: "2026-12-02"
content_type: landing
---

This guide is for [Segment](https://www.twilio.com/docs/segment) customers who are migrating off Segment and onto [Databricks CustomerLake](https://www.databricks.com/product/customerlake-cdp), with Snowplow for real-time data collection.

Snowplow replaces Segment's data collection. It collects customer data from your websites, apps, and servers, validates it, and loads it into Databricks in real time. CustomerLake replaces Segment's profiles, audiences, and activation. It builds them on the data in Databricks.

The migration has two parts. Between them, you decide whether to go ahead, based on what you saw in Part 1.

![Timeline of the two parts of the migration. In Part 1, Segment keeps running, an adapter copies its events to Snowplow, and a first CustomerLake audience is built. After a decision point, Part 2 replaces the adapter with native Snowplow tracking one platform at a time, and Segment is switched off at the end.](images/migration-phases-segment.svg)

Each step shows how to do it with a coding agent first, where an agent can do it, and then how to do it yourself.

## Choose where to start

Most teams start with Part 1, because it needs no changes to your tracking calls:

| I want to | Go to |
| --- | --- |
| Copy my existing Segment events into Snowplow without changing my tracking calls, check the data in Databricks, and activate a first audience from CustomerLake, while Segment keeps running | [Part 1: Run Snowplow in parallel with Segment](/docs/migration-guides/segment-to-customerlake/parallel-run/index.md) |
| Replace my Segment tracking with native Snowplow tracking, so that I can switch Segment off safely | [Part 2: Replace Segment with Snowplow](/docs/migration-guides/segment-to-customerlake/full-migration/index.md) |

## What replaces what

Each part of your Segment setup has an equivalent after the migration:

| In Segment | After migration |
| --- | --- |
| Sources: [analytics.js](https://www.twilio.com/docs/segment/connections/sources/catalog/libraries/website/javascript), mobile SDKs, server libraries | Snowplow [trackers](/docs/sources/index.md) |
| [Tracking Plans](https://www.twilio.com/docs/segment/protocols/tracking-plan/create) | Snowplow [tracking plans](/docs/fundamentals/tracking-plans/index.md) and [data structures](/docs/event-studio/data-structures/index.md) |
| [Databricks warehouse destination](https://www.twilio.com/docs/segment/connections/storage/catalog/databricks) | Snowplow [Databricks Streaming Loader](/docs/destinations/warehouses-lakes/databricks/index.md) |
| [Identity resolution](https://www.twilio.com/docs/segment/unify/identity-resolution) in Unify | Session stitching in the Snowplow [Unified Digital dbt package](/docs/modeling-your-data/modeling-your-data-with-dbt/dbt-models/dbt-unified-data-model/index.md). Optionally, [Snowplow Identities](/docs/identities/index.md). |
| Profiles and audiences in Unify and Engage | [Databricks CustomerLake](https://www.databricks.com/product/customerlake-cdp) |
| Destinations | CustomerLake syncs for audiences, Snowplow [event forwarding](/docs/destinations/forwarding-events/index.md) for event streams |

## Other approaches

The two-part migration suits most Segment customers. These alternatives fit other situations:

- Start with native tracking and skip the adapter. Follow the [Segment to Snowplow guide](/docs/migration-guides/segment/index.md). This takes longer to start, and you don't have to replace the adapter later.
- Make no changes to your web pages. Connect the Destination Function to your website source in place of the plugin. Events arrive later and without Snowplow sessions or page pings.
- Keep your historical Segment data separate, or backfill it into the Snowplow format. See the [Segment to Snowplow guide](/docs/migration-guides/segment/index.md#1-assess-and-plan).
- Load Snowplow data into another warehouse. The blueprint [Running Databricks CustomerLake on Snowplow data](https://snowplow.io/resources/blueprint-running-databricks-customerlake-on-snowplow-data) describes how CustomerLake can read tables in other platforms through [Unity Catalog federation](https://docs.databricks.com/aws/en/query-federation/).
