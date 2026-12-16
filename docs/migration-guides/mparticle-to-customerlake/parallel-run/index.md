---
title: "Run Snowplow in parallel with mParticle and activate a first CustomerLake audience"
sidebar_label: "Part 1: Parallel run"
sidebar_position: 1
description: "Copy your existing mParticle web events into Snowplow without changing your tracking calls, check the data in Databricks against mParticle, and activate a first audience from Databricks CustomerLake."
keywords: ["mParticle", "sideloaded kit", "Databricks", "CustomerLake", "migration", "parallel run"]
date: "2026-12-16"
content_type: how-to
---

import SetUpCodingAgent from '@site/docs/reusable/customerlake-migration/_set-up-coding-agent.md';
import ConnectDatabricks from '@site/docs/reusable/customerlake-migration/_connect-databricks.md';
import ModelTheData from '@site/docs/reusable/customerlake-migration/_model-the-data.md';
import BuildAudience from '@site/docs/reusable/customerlake-migration/_build-audience.md';

This is Part 1 of the [mParticle to Snowplow and Databricks CustomerLake migration](/docs/migration-guides/mparticle-to-customerlake/index.md). It sets up a parallel run on your website without changing your tracking calls.

By the end of this part, your mParticle web events are flowing into Databricks through Snowplow, you've checked them against your mParticle data, and one audience is live in a destination. Your mParticle connections and audiences don't change, and mParticle keeps running throughout.

## Before you begin

You need:

- A Snowplow account. If you already run Snowplow, use your existing pipeline. If you don't, you can start with the [free trial](/docs/get-started/free-trial/index.md). It gives you a hosted pipeline for 14 days at no cost, so you can compare Snowplow and CustomerLake with your current setup before you commit. The trial is capped at around 20 events per second, allows one warehouse or lake destination, and doesn't support first-party tracking on your own domain. Use it with a staging site or a share of your traffic. [Contact sales](https://console.snowplowanalytics.com/contact-us) to extend it.
- A Databricks workspace with [Unity Catalog](https://docs.databricks.com/aws/en/data-governance/unity-catalog/). The Snowplow Streaming Loader uses Lakeflow, which needs a Premium Databricks account.
- CustomerLake enabled in your workspace. CustomerLake is in [Beta](https://www.databricks.com/blog/customerlake-beta). To get access, contact your Databricks account team.
- A website that installs the mParticle Web SDK from npm, at version 2.22.0 or later, and access to its code. mParticle supports custom kits only when you [host the SDK yourself](https://docs.mparticle.com/developers/client-sdks/web/self-hosting/). If your site loads mParticle from its CDN snippet, move to self-hosting first, or start with native tracking in [Part 2](/docs/migration-guides/mparticle-to-customerlake/full-migration/index.md).

<SetUpCodingAgent />

## Steps

Work through these steps in order. Each one builds on the data from the step before.

<Steps>

<ConnectDatabricks />

### Copy your mParticle web events into Snowplow

Use the Snowplow [mParticle kit](https://github.com/snowplow/skills/tree/main/plugins/snowplow/skills/existing-analytics/scripts/mparticle) to send a copy of each web event to Snowplow. It's a [sideloaded kit](https://docs.mparticle.com/developers/client-sdks/web/kits/): code that you register with the mParticle Web SDK, and that receives each event in the browser. Your existing `logEvent`, `logPageView`, and `eCommerce` calls stay as they are, and there's nothing to set up in the mParticle dashboard.

With your agent, open your website's repository and ask:

```txt
Use the Snowplow existing-analytics skill to send our mParticle web
events to Snowplow with the sideloaded kit. Test against my Console
development environment first.
```

The agent does three things:

1. It creates the [`external_event`](https://github.com/snowplow/skills/blob/main/plugins/snowplow/skills/existing-analytics/references/schemas/external_event.json) and [`external_identity`](https://github.com/snowplow/skills/blob/main/plugins/snowplow/skills/existing-analytics/references/schemas/external_identity.json) schemas in your Snowplow account, under your vendor.
2. It adds the [Snowplow JavaScript tracker](/docs/sources/web-trackers/index.md) and the kit to your site, and registers the kit in the configuration you pass to `mParticle.init`.
3. It sends test events to your development environment and checks that none failed.

The agent creates the schemas in your development environment only. You promote them to production in [Check that data is flowing](#check-that-data-is-flowing), before real traffic flows.

To do it yourself, follow the [mParticle setup steps](https://github.com/snowplow/skills/blob/main/plugins/snowplow/skills/existing-analytics/references/mparticle.md) in the Snowplow skills repository.

:::note[Test on your own site before you go live]
The kit is tested in a browser with mParticle Web SDK 2.83.0, with mParticle's servers simulated. It isn't tested with Web SDK version 3 or in a live mParticle workspace. Test against your development environment before you send real traffic. mParticle doesn't provide support for sideloaded kits.
:::

This is how mParticle events arrive in Snowplow:

| mParticle event | Snowplow event |
| --- | --- |
| `logPageView` | `page_view` |
| `eCommerce.logProductAction` with `ViewDetail`, `AddToCart`, or `Purchase` | `snowplow_ecommerce_action`, with product, cart, and transaction entities |
| `logEvent` with the `Search` event type | `site_search` |
| A login that sets the `customerid` identity | `identify`, with the customer ID only |
| Every other `logEvent` call | `external_event`, with the mParticle event name |

An `external_event` has a fixed set of fields: a plan, a value, a currency, an item ID, a category, a search term, and a group ID. Other custom attributes aren't copied. User attributes, calculated attributes, email addresses, and identities other than the customer ID aren't copied either. You get your custom attributes back when you move that event to native tracking in [Part 2](/docs/migration-guides/mparticle-to-customerlake/full-migration/index.md).

Every event carries an `external_identity` entity with the mParticle identifiers:

| mParticle identifier | Snowplow field |
| --- | --- |
| `customerid` | `user_id` on the event |
| Device ID | `anonymous_id` in `external_identity` |
| mParticle ID (MPID) | `user_id` in `external_identity` |
| Session ID | `session_id` in `external_identity` |
| Source message ID | `event_id` in `external_identity` |

The Snowplow tracker sets its own cookies when it loads. Load the tracker and the kit only after your consent tool allows analytics. mParticle's consent rules for connections don't apply to a sideloaded kit. See [Privacy and consent](/docs/signals/data-sources/existing-analytics/how-it-works/privacy-and-consent/index.md).

The kit runs inside the mParticle Web SDK, which sends nothing to kits until mParticle's servers have identified the visitor. If you cancel mParticle, the kit stops too. Because of this limit, use the kit to run Snowplow in parallel with mParticle and validate the approach before you replace your mParticle tracking with native Snowplow tracking.

Leave your mobile apps and server-side sources on mParticle during this part. They move to native tracking in Part 2. Pages that run inside your mobile app also send nothing to the kit if they pass their events to the native mParticle SDK.

### Check that data is flowing

With your agent, ask:

```txt
What's the status of my Snowplow pipeline, and are there any failed
events in the last 24 hours?
```

To check yourself, work in this order:

1. Send test events to your development environment. It's a test Collector, separate from your pipeline, that keeps the events it receives for seven days so that you can check them before real traffic flows. Every trial includes one. On other accounts, [create one](/docs/testing/snowplow-micro/console/index.md) under **Settings** > **Workspaces**.

   In [Snowplow Console](https://console.snowplowanalytics.com), go to **Pipelines** and select your development environment. Its page shows the Collector endpoint. Use it as the Collector address in the kit's settings.
2. Send a page view, a product view, a purchase, and a login, then select **Open dashboard**. The dashboard lists each test event with its status, application ID, and event name.
3. Promote the `external_event` and `external_identity` schemas to production. Until you do, every event the kit sends to your pipeline fails validation, page views included. Ask your agent:

   ```txt
   Promote the external_event and external_identity schemas to production.
   ```

   To do it yourself, in Console go to **Data structures**, open each schema, and select **Migrate to production**. You need the **Edit on production** permission. See [Test, promote, and publish](/docs/event-studio/test-and-publish/index.md).
4. When the test events look right and the schemas are in production, point the kit at your pipeline's Collector and release your site.
5. In the Databricks [SQL editor](https://docs.databricks.com/aws/en/compute/sql-warehouse/), count the events loaded today:

   ```sql
   SELECT event_name, COUNT(*) AS events
   FROM snowplow.events
   WHERE DATE(collector_tstamp) = CURRENT_DATE()
   GROUP BY 1
   ORDER BY 2 DESC;
   ```

If events are missing, see [Troubleshooting](#troubleshooting).

### Reconcile mParticle and Snowplow data in Databricks

Run both systems in parallel and compare the two datasets in the same Databricks workspace:

1. Load your mParticle events into Databricks with mParticle's [Databricks warehouse output](https://docs.mparticle.com/integrations/databricks/data-warehouse/). It loads every 90 minutes, or after 100,000 messages. mParticle creates a separate table for each event type that passes a volume threshold, and puts the rest in a table whose name ends in `otherevents`.
2. Compare daily counts for each event, for your website only. This query counts the copied events by their mParticle name:

   ```sql
   SELECT ei.event_name AS mparticle_event, COUNT(*) AS events
   FROM snowplow.events
   LATERAL VIEW EXPLODE(contexts_com_example_external_identity_1) t AS ei
   WHERE DATE(collector_tstamp) = DATE'2026-12-01'
   GROUP BY 1
   ORDER BY 2 DESC;
   ```

   Replace `com_example` in the column name with your own vendor.

3. Compare orders by transaction ID and total revenue for the same day.
4. Match individual events if you can. The kit copies mParticle's source message ID into the `event_id` field of `external_identity`. mParticle doesn't publish the column list for its Databricks tables, so run `DESCRIBE TABLE` on one of them to check whether it includes the source message ID.
5. Explain each difference. Start with the [failed events table](/docs/monitoring/exploring-failed-events/index.md), which shows events that Snowplow rejected because they didn't match their schema.

The two datasets won't match exactly. Explain each difference before you accept it:

| Cause | What you'll see | How to check |
| --- | --- | --- |
| Mobile and server-side events in mParticle | More events in mParticle | Filter the mParticle tables to your web platform |
| mParticle [Rules](https://docs.mparticle.com/guides/data-platform/rules/) | Events or values that differ between the two | Rules run on mParticle's servers, so the kit sees each event before they change or drop it. List your active Rules. |
| Events logged with `shouldUploadEvent` set to `false` | More events in Snowplow | Search your code for `shouldUploadEvent`. These events go to kits but not to mParticle. |
| Schema validation | Fewer events in Snowplow for one event type | Query the failed events table |
| Ad blockers and consent | Small differences in both directions | Compare by browser, and check when each library loads relative to consent |
| Different time zones | Events falling on different days around midnight | Snowplow's `collector_tstamp` is in UTC. Convert the mParticle timestamps to UTC. |
| Different session definitions | Session counts differ while event counts match | Compare events and users first, then sessions |

<ModelTheData />

[Part 2](/docs/migration-guides/mparticle-to-customerlake/full-migration/index.md) describes [Snowplow Identities](/docs/identities/index.md), which resolves identity across devices and platforms.

A session needs at least one page view, screen view, or page ping event. The web events the kit copies include page views. Users who only use your mobile apps appear in these tables after you move the apps to native tracking in Part 2.

<BuildAudience />

### Decide whether to go ahead

mParticle is still running and nothing has been removed, so this is a safe point to stop and review. These questions may help:

- Do the Snowplow and mParticle datasets match closely enough for you, with each difference from the reconciliation explained?
- Did the audience reach your destination with the people you expected?
- Does your team have what it needs in Databricks to build the audiences it uses today?
- Does every mParticle connection you still need have a replacement?

If you're happy with the answers, continue to [Part 2](/docs/migration-guides/mparticle-to-customerlake/full-migration/index.md).

</Steps>

## Troubleshooting

If events don't reach the `events` table, check these causes:

- Every event from the kit fails validation: the `external_event` and `external_identity` schemas aren't in production. Check for [failed events](/docs/fundamentals/failed-events/index.md) in Console. See [Monitoring](/docs/monitoring/index.md).
- No Snowplow events leave the page, and mParticle's own requests fail or are blocked: the Web SDK sends events to kits only after its identify request succeeds. Check for a failed identify request in your browser's network panel.
- No Snowplow events leave the page, and mParticle works: the kit isn't registered. Check that it's in the `sideloadedKits` list you pass to `mParticle.init`, and that the site uses the self-hosted SDK.
- Some events are missing: an mParticle data plan that blocks unplanned data in the browser also blocks it for kits. Check the plan's settings.
- Page views arrive twice: your site already sends native Snowplow page views. Turn one of them off.

To do more in CustomerLake, the [blueprint](https://snowplow.io/resources/blueprint-running-databricks-customerlake-on-snowplow-data) has a library of starting audiences for acquisition, retention, and suppression, and syncs to advertising platforms. It also describes how CustomerLake can create an attribute definition from a screenshot of an audience definition in another tool, which you can use to move your mParticle audiences.
