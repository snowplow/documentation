---
title: "Migrate from mParticle to Snowplow and Databricks CustomerLake"
sidebar_label: "mParticle to Snowplow and CustomerLake"
sidebar_position: 0.7
description: "For mParticle customers moving to Databricks CustomerLake: replace mParticle with Snowplow for data collection, load customer data into Databricks in real time, then build and activate audiences in CustomerLake."
keywords: ["mParticle", "Databricks", "CustomerLake", "migration", "CDP", "parallel run"]
date: "2026-12-16"
content_type: landing
---

This guide is for customers who use [mParticle](https://docs.mparticle.com/) to collect and route customer data, and who are moving their customer data and audiences to [Databricks CustomerLake](https://www.databricks.com/product/customerlake-cdp), with Snowplow for real-time data collection.

Snowplow replaces mParticle's data collection. It collects customer data from your websites, apps, and servers, validates it, and loads it into Databricks in real time. CustomerLake replaces mParticle's profiles, audiences, and activation. It builds them on the data in Databricks.

The migration has two parts. Between them, you decide whether to go ahead, based on what you saw in Part 1.

![Timeline of the two parts of the migration. In Part 1, mParticle keeps running, an adapter copies its web events to Snowplow, and a first CustomerLake audience is built. After a decision point, Part 2 replaces the adapter with native Snowplow tracking one platform at a time, and mParticle is switched off at the end.](images/migration-phases-mparticle.svg)

The two parts cover these steps:

- Part 1: connect Snowplow to Databricks, copy your mParticle web events with the adapter, check and reconcile the data, and build and activate a first audience.
- Part 2: move to native Snowplow tracking one platform at a time, reconcile again, move your connections, and switch mParticle off.

Each step shows how to do it with a coding agent first, where an agent can do it, and then how to do it yourself.

## Choose where to start

Most teams start with Part 1, because it needs no changes to your tracking calls:

| I want to | Go to |
| --- | --- |
| Copy my existing mParticle web events into Snowplow without changing my tracking calls, check the data in Databricks, and activate a first audience from CustomerLake, while mParticle keeps running | [Part 1: Run Snowplow in parallel with mParticle](/docs/migration-guides/mparticle-to-customerlake/parallel-run/index.md) |
| Replace my mParticle tracking with native Snowplow tracking on every platform, so that I can switch mParticle off safely | [Part 2: Replace mParticle with Snowplow](/docs/migration-guides/mparticle-to-customerlake/full-migration/index.md) |

Part 1 covers websites. Mobile apps and server-side sources move straight to native tracking in Part 2.

## What replaces what

Each part of your mParticle setup has an equivalent after the migration:

| In mParticle | After migration |
| --- | --- |
| Web, iOS, Android, and server SDKs | Snowplow [trackers](/docs/sources/index.md) |
| [Data plans](https://docs.mparticle.com/guides/data-platform/data-planning/) in Data Master | Snowplow [tracking plans](/docs/fundamentals/tracking-plans/index.md) and [data structures](/docs/event-studio/data-structures/index.md) |
| Blocked and unplanned data | [Failed events](/docs/fundamentals/failed-events/index.md) |
| [Databricks warehouse output](https://docs.mparticle.com/integrations/databricks/data-warehouse/) | The Snowplow [Databricks Streaming Loader](/docs/destinations/warehouses-lakes/databricks/index.md) |
| [IDSync](https://docs.mparticle.com/guides/customer-360/idsync/components/) | Session stitching in the Snowplow [Unified Digital dbt package](/docs/modeling-your-data/modeling-your-data-with-dbt/dbt-models/dbt-unified-data-model/index.md). Optionally, [Snowplow Identities](/docs/identities/index.md). |
| [Calculated attributes](https://docs.mparticle.com/guides/customer-360/calculated-attributes/overview/) | Attributes in CustomerLake |
| [Audiences](https://docs.mparticle.com/guides/audiences/overview/) and audience connections | [Databricks CustomerLake](https://www.databricks.com/product/customerlake-cdp) |
| Event connections to other tools | Snowplow [event forwarding](/docs/destinations/forwarding-events/index.md) |
| [Rules](https://docs.mparticle.com/guides/data-platform/rules/) | Snowplow [enrichments](/docs/pipeline/enrichments/index.md), or logic in your data models |

mParticle has more pre-built integrations than Snowplow event forwarding and CustomerLake. Before you start, list the connections that are active in your mParticle account and check each one against the Snowplow [event forwarding integrations](/docs/destinations/forwarding-events/integrations/index.md) and the CustomerLake [destinations](https://docs.databricks.com/aws/en/custmrlke/campaign-agents/deliver-data/).

## Other approaches

The two-part migration suits most mParticle customers with a website. These alternatives fit other situations:

- Start with native tracking and skip the adapter. This suits teams that mostly track mobile apps, and teams that don't host the mParticle Web SDK themselves. Go to [Part 2](/docs/migration-guides/mparticle-to-customerlake/full-migration/index.md), and use the steps in [Part 1](/docs/migration-guides/mparticle-to-customerlake/parallel-run/index.md) to connect Databricks and build your first audience.
- Use mParticle's [Snowplow output](https://docs.mparticle.com/integrations/snowplow/event/). You configure it in mParticle with no code. Custom attributes arrive as one untyped object, and purchases don't use the Snowplow ecommerce events, so the data needs more modeling in Databricks. Snowplow doesn't recommend it for this migration.
- Load Snowplow data into another warehouse. The blueprint [Running Databricks CustomerLake on Snowplow data](https://snowplow.io/resources/blueprint-running-databricks-customerlake-on-snowplow-data) describes how CustomerLake can read tables in other platforms through [Unity Catalog federation](https://docs.databricks.com/aws/en/query-federation/).
