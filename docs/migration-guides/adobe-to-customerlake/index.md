---
title: "Migrate from Adobe to Snowplow and Databricks CustomerLake"
sidebar_label: "Adobe to Snowplow and CustomerLake"
sidebar_position: 0.6
description: "For Adobe Analytics and Real-Time CDP customers moving to Databricks CustomerLake: replace Adobe data collection with Snowplow, load customer data into Databricks in real time, then build and activate audiences in CustomerLake."
keywords: ["Adobe Analytics", "Adobe Real-Time CDP", "Adobe Experience Platform", "Databricks", "CustomerLake", "migration", "parallel run"]
date: "2026-12-16"
content_type: landing
---

This guide is for customers who collect data with [Adobe Analytics](https://experienceleague.adobe.com/en/docs/analytics/implementation/home) or the [Adobe Experience Platform Web SDK](https://experienceleague.adobe.com/en/docs/experience-platform/web-sdk/home), and who are moving their customer data and audiences to [Databricks CustomerLake](https://www.databricks.com/product/customerlake-cdp), with Snowplow for real-time data collection.

Snowplow replaces Adobe's data collection. It collects customer data from your websites, apps, and servers, validates it, and loads it into Databricks in real time. CustomerLake replaces the profiles, audiences, and activation in Adobe Real-Time CDP. It builds them on the data in Databricks.

The migration has two parts. Between them, you decide whether to go ahead, based on what you saw in Part 1.

![Timeline of the two parts of the migration. In Part 1, Adobe keeps running, an adapter copies its events to Snowplow, and a first CustomerLake audience is built. After a decision point, Part 2 replaces the adapter with native Snowplow tracking one platform at a time, and Adobe data collection is switched off at the end.](images/migration-phases-adobe.svg)

The two parts cover these steps:

- Part 1: connect Snowplow to Databricks, copy your Adobe events with the adapter, check and reconcile the data, and build and activate a first audience.
- Part 2: move to native Snowplow tracking one platform at a time, reconcile again, move your destinations, and switch Adobe data collection off.

Each step shows how to do it with a coding agent first, where an agent can do it, and then how to do it yourself.

## Choose where to start

Most teams start with Part 1, because it needs no changes to your tracking calls:

| I want to | Go to |
| --- | --- |
| Copy my existing Adobe events into Snowplow without changing my tracking calls, check the data in Databricks, and activate a first audience from CustomerLake, while Adobe keeps running | [Part 1: Run Snowplow in parallel with Adobe](/docs/migration-guides/adobe-to-customerlake/parallel-run/index.md) |
| Replace my Adobe tracking with native Snowplow tracking, so that I can switch Adobe data collection off safely | [Part 2: Replace Adobe with Snowplow](/docs/migration-guides/adobe-to-customerlake/full-migration/index.md) |

## What replaces what

These parts of your Adobe setup have an equivalent after the migration:

| In Adobe | After migration |
| --- | --- |
| [Web SDK](https://experienceleague.adobe.com/en/docs/experience-platform/web-sdk/home), AppMeasurement, and Mobile SDK | Snowplow [trackers](/docs/sources/index.md) |
| [XDM schemas](https://experienceleague.adobe.com/en/docs/experience-platform/xdm/ui/resources/schemas), or the props, eVars, and events in your [solution design reference](https://experienceleague.adobe.com/en/docs/analytics/implementation/prepare/solution-design) | Snowplow [tracking plans](/docs/fundamentals/tracking-plans/index.md) and [data structures](/docs/event-studio/data-structures/index.md) |
| [Analytics Data Feeds](https://experienceleague.adobe.com/en/docs/analytics/export/analytics-data-feed/data-feed-overview) and Experience Platform datasets | The `events` table in Databricks, loaded by the Snowplow [Databricks Streaming Loader](/docs/destinations/warehouses-lakes/databricks/index.md) |
| Identity Service graphs | Session stitching in the Snowplow [Unified Digital dbt package](/docs/modeling-your-data/modeling-your-data-with-dbt/dbt-models/dbt-unified-data-model/index.md). Optionally, [Snowplow Identities](/docs/identities/index.md). |
| Profiles and [audiences](https://experienceleague.adobe.com/en/docs/experience-platform/segmentation/home) in Real-Time CDP | [Databricks CustomerLake](https://www.databricks.com/product/customerlake-cdp) |
| Real-Time CDP destinations and [event forwarding](https://experienceleague.adobe.com/en/docs/experience-platform/tags/event-forwarding/overview) | CustomerLake syncs for audiences, Snowplow [event forwarding](/docs/destinations/forwarding-events/index.md) for event streams |
| Reports in Analysis Workspace | Your BI tool or notebooks on the Snowplow tables in Databricks |

The migration doesn't replace the other Adobe products you may use:

- [Adobe Target](https://experienceleague.adobe.com/en/docs/target/using/target-home) runs experiments and personalization on your pages.
- [Adobe Journey Optimizer](https://experienceleague.adobe.com/en/docs/journey-optimizer/using/get-started/get-started) sends messages and runs journeys.
- Adobe Campaign sends messages. If you keep Adobe Campaign v8, CustomerLake can [sync audiences to it](https://docs.databricks.com/aws/en/custmrlke/campaign-agents/deliver-data/marketing/adobe-campaign-v8/).

List the Adobe products that read from your Adobe data before you start. If you keep one of them, it still needs the data it uses today, so keep the Adobe collection that feeds it.

## Other approaches

The two-part migration suits most Adobe customers. These alternatives fit other situations:

- Start with native tracking and skip the adapter. Follow the [Adobe Analytics to Snowplow guide](/docs/migration-guides/adobe-analytics/index.md). This takes longer to start, and you don't have to replace the adapter later.
- Make no changes to your web pages. If your Adobe contract includes event forwarding, send your website's events through it in place of the browser adapter. Events arrive later and without Snowplow sessions or page pings.
- Keep your historical Adobe data separate, or backfill it into the Snowplow format. See the [Adobe Analytics to Snowplow guide](/docs/migration-guides/adobe-analytics/index.md#1-assess-and-plan).
- Load Snowplow data into another warehouse. The blueprint [Running Databricks CustomerLake on Snowplow data](https://snowplow.io/resources/blueprint-running-databricks-customerlake-on-snowplow-data) describes how CustomerLake can read tables in other platforms through [Unity Catalog federation](https://docs.databricks.com/aws/en/query-federation/).
