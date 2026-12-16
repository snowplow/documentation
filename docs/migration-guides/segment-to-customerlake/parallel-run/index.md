---
title: "Run Snowplow in parallel with Segment and activate a first CustomerLake audience"
sidebar_label: "Part 1: Parallel run"
sidebar_position: 1
description: "Copy your existing Segment events into Snowplow without changing your tracking calls, check the data in Databricks against Segment, and activate a first audience from Databricks CustomerLake."
keywords: ["Segment", "Databricks", "CustomerLake", "migration", "parallel run", "existing analytics adapter"]
date: "2026-12-02"
content_type: how-to
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

This is Part 1 of the [Segment to Snowplow and Databricks CustomerLake migration](/docs/migration-guides/segment-to-customerlake/index.md). It sets up a parallel run without changing your tracking calls.

By the end of this part, your Segment events are flowing into Databricks through Snowplow, you've checked them against your Segment data, and one audience is live in a destination. Your Segment setup doesn't change, and Segment keeps running throughout.

## Before you begin

You need:

- A Snowplow account. If you already run Snowplow, use your existing pipeline. If you don't, you can start with the [free trial](/docs/get-started/free-trial/index.md). It gives you a hosted pipeline for 14 days at no cost, so you can compare Snowplow and CustomerLake with your current setup before you commit. The trial is capped at around 20 events per second, allows one warehouse or lake destination, and doesn't support first-party tracking on your own domain. Use it with a staging site or a share of your traffic. [Contact sales](https://console.snowplowanalytics.com/contact-us) to extend it.
- A Databricks workspace with [Unity Catalog](https://docs.databricks.com/aws/en/data-governance/unity-catalog/). The Snowplow Streaming Loader uses Lakeflow, which needs a Premium Databricks account.
- CustomerLake enabled in your workspace. CustomerLake is in [Beta](https://www.databricks.com/blog/customerlake-beta). To get access, contact your Databricks account team.
- Access to your [Segment workspace](https://app.segment.com) and to the code or tag manager that loads analytics.js.

### Set up your coding agent

A coding agent is recommended. It does most of the work in copying your events and checking the data. You can do every step without one.

1. Use [Claude Code](https://claude.com/product/claude-code), [Cursor](https://cursor.com/), or [Codex](https://openai.com/codex).
2. Install the Snowplow plugin:

   ```bash
   npx plugins add snowplow/skills
   ```

3. The first time the agent uses it, a browser window opens. Log in to [Snowplow Console](https://console.snowplowanalytics.com) to authorize it.

![Snowplow Console home page, showing the Snowplow Assistant prompt box and the install command for the Snowplow MCP server and skills](images/console-home-agent-setup.png)

*The Console home page, where you'll find the install command for the Snowplow MCP server and skills.*

The plugin installs the [Snowplow MCP server](/docs/ai/snowplow-mcp/index.md), which connects the agent to your Snowplow account, and the Snowplow [skills](/docs/ai/skills/index.mdx), which hold Snowplow's tested setup steps and tracking design guidance.

## Steps

Work through these steps in order. Each one builds on the data from the step before.

<Steps>

### Connect Snowplow to Databricks

Add Databricks as the destination for your Snowplow pipeline:

1. In [Snowplow Console](https://console.snowplowanalytics.com), go to **Destinations** > **Warehouses and lakes** and select **Add destination**.
2. Select **Databricks (Streaming Loader)**, then **Next**. The Streaming Loader is available for pipelines on AWS, Azure, and GCP.
3. Fill in the **Destination details** and **Connection details** pages. Console shows the steps to create the storage location, volume, and service principal in Databricks. See [Databricks destination](/docs/destinations/warehouses-lakes/databricks/index.md).
4. Turn on [loading of failed events](/docs/monitoring/exploring-failed-events/index.md) into a separate table. You'll use it when you reconcile the data.

![Snowplow Console, the Add destination page with Databricks (Streaming Loader) selected](images/console-add-destination-databricks.png)

*Choose Databricks (Streaming Loader) on the Add destination page.*

Snowplow loads all events into a single `events` table in the Unity Catalog schema you choose.

### Copy your Segment events into Snowplow

Use the [Segment adapter](/docs/signals/data-sources/existing-analytics/tools/segment/index.md) to send a copy of each Segment call to Snowplow. Your existing `analytics.track`, `analytics.page`, and `analytics.identify` calls stay as they are.

Set up each platform in turn. Start with web.

<Tabs groupId="platform" queryString>
<TabItem value="web" label="Web" default>

With your agent, open the repository that loads analytics.js and ask:

```txt
Use the Snowplow existing-analytics skill to send our Segment events to
Snowplow with the client-side approach. Test against my Console
development environment first.
```

The agent does three things:

1. It creates the [`external_event`](https://github.com/snowplow/skills/blob/main/plugins/snowplow/skills/existing-analytics/references/schemas/external_event.json) and [`external_identity`](https://github.com/snowplow/skills/blob/main/plugins/snowplow/skills/existing-analytics/references/schemas/external_identity.json) schemas in your Snowplow account, under your vendor.
2. It adds the [Snowplow JavaScript tracker](/docs/sources/web-trackers/index.md) and a destination plugin next to your Segment snippet. The plugin needs analytics.js 2.0.
3. It sends test events to your development environment and checks that none failed.

The agent creates the schemas in your development environment only. You promote them to production in the next step, before real traffic flows.

![A coding agent's summary after running the web prompt: two schemas created in the development environment, the adapter and tracker scripts added to the site, and a table of Segment calls with the Snowplow events they became](images/agent-summary.png)

*The agent's summary after a test run on a demo store: the schemas it created, the files it changed, and the event each Segment call became.*

To do it yourself, follow [Set up the client-side approach](/docs/signals/data-sources/existing-analytics/tools/segment/index.md#set-up-the-client-side-approach).

The plugin passes each Segment call to the Snowplow tracker, which sends it to your Snowplow Collector. The tracker adds its own user and session identifiers and page pings.

The plugin copies every call that analytics.js makes, so it follows the consent rules you apply to Segment. If analytics.js loads before a visitor consents, the copy to Snowplow is sent too. See [Privacy and consent](/docs/signals/data-sources/existing-analytics/how-it-works/privacy-and-consent/index.md).

</TabItem>
<TabItem value="mobile" label="Mobile apps">

Events from Segment's mobile SDKs reach Snowplow through a [Destination Function](https://www.twilio.com/docs/segment/connections/functions/destination-functions) in your Segment workspace.

:::note[Test the function before you go live]
The Destination Function code is tested outside Segment, but not as a deployed function in a Segment workspace. Test it against your development environment before you connect it to your pipeline. See [Set up the server-side approach](/docs/signals/data-sources/existing-analytics/tools/segment/index.md#set-up-the-server-side-approach).
:::

To create the function:

1. Get the code to paste. It has two parts: the adapter script, then the function handlers. The adapter defines `SegmentSnowplow`, which the handlers call.

   With your agent, ask:

   ```txt
   Use the Snowplow existing-analytics skill to send our Segment events to
   Snowplow with the server-side approach. Give me the Destination Function
   code to paste into Segment.
   ```

   The agent returns both parts joined, with your vendor already set.

   To do it yourself:

   1. Copy the adapter script, [`segment-snowplow-adapter.js`](https://github.com/snowplow/skills/blob/main/plugins/snowplow/skills/existing-analytics/scripts/segment/segment-snowplow-adapter.js). On line 10, replace `com.example` in `vendor: 'com.example'` with your vendor: the one you created the `external_event` and `external_identity` schemas under.
   2. Below the adapter script, add these handlers. They're copied from the [Segment setup reference](https://github.com/snowplow/skills/blob/main/plugins/snowplow/skills/existing-analytics/references/segment.md#server-side-destination-function).

      ```js
      async function send(events, settings) {
        SegmentSnowplow.ADAPTER.aid = settings.appId || SegmentSnowplow.ADAPTER.aid;
        let res;
        try {
          res = await fetch(settings.collectorUrl.replace(/\/$/, '') + '/com.snowplowanalytics.snowplow/tp2', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
            body: JSON.stringify(SegmentSnowplow.toPayload(events)),
          });
        } catch (e) {
          throw new RetryError('collector unreachable: ' + e.message);
        }
        if (res.status >= 500 || res.status === 429) throw new RetryError('collector ' + res.status);
        if (!res.ok) throw new ValidationError('collector rejected ' + res.status);
      }

      async function onTrack(event, settings) { await send([event], settings); }
      async function onPage(event, settings) { await send([event], settings); }
      async function onScreen(event, settings) { await send([event], settings); }
      async function onIdentify(event, settings) { await send([event], settings); }
      async function onGroup(event, settings) { await send([event], settings); }
      async function onAlias(event, settings) { await send([event], settings); }

      // One collector request per batch.
      async function onBatch(events, settings) { await send(events, settings); }
      ```

      `RetryError` tells Segment to retry an event later, for example when your Collector is unreachable. `ValidationError` tells Segment not to retry.

2. In your [Segment workspace](https://app.segment.com), go to **Connections** > **Catalog** and open the **Functions** tab. Select **Create Function**, choose **Destination**, then select **Next: Build Function**.
3. Paste the code into the editor, replacing the template code that is there.
4. On the **Settings** tab, select **Add Setting** twice. Label the first `Collector URL` and the second `App ID`. Segment names them `collectorUrl` and `appId`, which are the names the code reads. `collectorUrl` is your Collector URL without a path, for example `https://collector.example.com`. `appId` is a name for this source. Use a different `appId` from your website's, so that you can check each platform separately.
5. Select **Next: Configure & Create**, then name and create the function. Connect it to your mobile sources and enable it.

![Segment, the New Destination Function page with the adapter script and handlers in the editor and the Collector URL and App ID settings added on the Settings tab](images/segment-destination-function.png)

*The Destination Function editor with the code pasted in, and the two settings added.*

Events on this route pass through Segment's queue first, so they arrive later. They have no Snowplow sessions, and the Segment `anonymousId` becomes the Snowplow `domain_userid`. Segment bills function execution time beyond its free allotment.

When Segment retries an event, for example because the Collector was slow to respond, the same event can arrive twice with the same `event_id`. Deduplicate on `event_id` in your data models.

</TabItem>
<TabItem value="server" label="Server-side and other sources">

Connect the same Destination Function that you set up for mobile apps to your server-side sources.

Don't connect it to a website that already uses the plugin. The same events would arrive twice.

</TabItem>
</Tabs>

This is how each Segment call arrives in Snowplow:

| Segment call | Snowplow event |
| --- | --- |
| `page` | `page_view` |
| `screen` | `page_view`, on the Destination Function route |
| `track` with a [Segment ecommerce spec](https://www.twilio.com/docs/segment/connections/spec/ecommerce/v2) event name, a price, and a currency | `snowplow_ecommerce_action`, with product and transaction entities |
| `track` named `Products Searched` | `site_search` |
| Any other `track` | `external_event`, with the Segment event name |
| `identify` | `identify`, with the user ID only. Traits are dropped. |
| `group` | `external_event` with the group ID |
| `alias` | `external_event`, on the Destination Function route only |

See [Event mapping](/docs/signals/data-sources/existing-analytics/how-it-works/event-mapping/index.md?analytics-tool=segment#map-events-from-each-tool) for every field.

Every event carries an `external_identity` entity with the Segment `anonymousId`, `userId`, and `messageId`. The Segment `userId` also becomes the Snowplow `user_id`. The adapter sends it unchanged, so if your `userId` is an email address, the email address reaches your Snowplow tables.

An `external_event` has a fixed set of fields, such as a value, a currency, an item ID, a search term, and a plan. Custom properties outside those fields aren't copied. You'll get them back when you move that event to native tracking in [Part 2](/docs/migration-guides/segment-to-customerlake/full-migration/index.md).

The plugin runs inside analytics.js, and the Destination Function runs in your Segment workspace. Neither works after you remove Segment. Because of this limit, use the adapter to run Snowplow in parallel with Segment and validate the approach before you replace your Segment tracking with native Snowplow tracking.

### Check that data is flowing

With your agent, ask:

```txt
What's the status of my Snowplow pipeline, and are there any failed
events in the last 24 hours?
```

To check yourself, work in this order for each platform you set up:

1. Send test events to your development environment. It's a test Collector, separate from your pipeline, that keeps the events it receives for seven days so that you can check them before real traffic flows. Every trial includes one. On other accounts, [create one](/docs/testing/snowplow-micro/console/index.md) under **Settings** > **Workspaces**.

   In [Snowplow Console](https://console.snowplowanalytics.com), go to **Pipelines** and select your development environment. Its page shows the Collector endpoint. Use it as the Collector URL in the web plugin or as `collectorUrl` in the Destination Function.

   ![Snowplow Console, a development environment page showing its Collector endpoint and the Open dashboard button](images/console-dev-environment.png)

   *The development environment page. Copy the Collector endpoint from here, then select Open dashboard to see what arrived.*

2. Select **Open dashboard**. The dashboard lists each test event with its status, application ID, and event name. Page pings start after 10 seconds on a page, so stay on a page for about 20 seconds to see them.

   ![The development environment dashboard listing four test events, three valid page views and one event that failed validation](images/dev-environment-dashboard.png)

   *The dashboard after four test events: three page views passed validation, and one custom event failed because its schema wasn't in the account yet.*

3. Promote the `external_event` and `external_identity` schemas to production. Until you do, every event the adapter sends to your pipeline fails validation, page views included. Ask your agent:

   ```txt
   Promote the external_event and external_identity schemas to production.
   ```

   To do it yourself, in Console go to **Data structures**, open each schema, and select **Migrate to production**. You need the **Edit on production** permission. See [Test, promote, and publish](/docs/event-studio/test-and-publish/index.md).

4. When the test events look right and the schemas are in production, point the web plugin or the Destination Function at your pipeline's Collector.
5. In the Databricks [SQL editor](https://docs.databricks.com/aws/en/compute/sql-warehouse/), count the events loaded today:

   ```sql
   SELECT event_name, COUNT(*) AS events
   FROM snowplow.events
   WHERE DATE(collector_tstamp) = CURRENT_DATE()
   GROUP BY 1
   ORDER BY 2 DESC;
   ```

   ![Databricks SQL editor showing an event count query on a Snowplow events table, with a result that lists page views, page pings, link clicks, and custom events](images/databricks-event-count.png)

   *Event counts in Databricks once events reach your pipeline. This shot uses a sample events table and counts its most recent day of data.*

If events are missing, see [Troubleshooting](#troubleshooting).

### Reconcile Segment and Snowplow data in Databricks

Run both systems in parallel and compare the two datasets in the same Databricks workspace:

1. If Segment doesn't already load into Databricks, add the Segment [Databricks destination](https://www.twilio.com/docs/segment/connections/storage/catalog/databricks). Segment creates a `pages` table, a `tracks` table, and one table per `track` event name. See the Segment [warehouse schema](https://www.twilio.com/docs/segment/connections/storage/warehouses/schema).
2. Compare daily counts for each event type.
3. Compare individual events. The Segment `id` column holds the `messageId`, and the adapter stores the same value in the `external_identity` entity. This query lists Segment `track` events with no matching Snowplow event:

   ```sql
   WITH snowplow_events AS (
     SELECT ei.event_id AS segment_message_id
     FROM snowplow.events
     LATERAL VIEW EXPLODE(contexts_com_example_external_identity_1) t AS ei
     WHERE DATE(collector_tstamp) = DATE'2026-12-01'
   )
   SELECT s.id, s.event, s.received_at
   FROM segment_web.tracks s
   LEFT ANTI JOIN snowplow_events sp ON s.id = sp.segment_message_id
   WHERE DATE(s.received_at) = DATE'2026-12-01';
   ```

   Replace `com_example` in the column name with your own vendor.

4. Compare orders by order ID and total revenue for the same day.
5. Explain each difference. Start with the [failed events table](/docs/monitoring/exploring-failed-events/index.md), which shows events that Snowplow rejected because they didn't match their schema.

The two datasets won't match exactly. Explain each difference before you accept it:

| Cause | What you'll see | How to check |
| --- | --- | --- |
| Schema validation | Fewer events in Snowplow for one event type | Query the failed events table |
| Tracking not rolled out everywhere | Fewer events in Snowplow for some pages, apps, or platforms | Compare counts by page path or application ID |
| Ad blockers and consent | Small differences in both directions | Compare by browser, and check when each tag loads relative to consent |
| Different timestamps | Events falling on different days around midnight | Compare the same type of timestamp in both tools. Snowplow's `collector_tstamp` is the time the Collector received the event. |
| Different session definitions | Session counts differ while event counts match | Compare events and users first, then sessions |

### Model the data

This step is optional, but it makes the next step easier. Without it, you can define the customer entity and attributes in CustomerLake directly on the `events` table, and write the session and user logic yourself. The rest of this guide uses the package's tables.

Install the [Unified Digital dbt package](/docs/modeling-your-data/modeling-your-data-with-dbt/dbt-models/dbt-unified-data-model/index.md). It supports Databricks and is part of a paid add-on. It builds these tables from the `events` table:

- `snowplow_unified_views`: one row per page view or screen view
- `snowplow_unified_sessions`: one row per session
- `snowplow_unified_users`: one row per user identifier
- `snowplow_unified_user_mapping`: links anonymous user identifiers to logged-in user IDs

The user mapping table is how anonymous activity is joined to a known user. When a visitor logs in, the package links their anonymous identifier to their user ID. This is called session stitching, and it's enough for the audience in the next step. [Part 2](/docs/migration-guides/segment-to-customerlake/full-migration/index.md) describes [Snowplow Identities](/docs/identities/index.md), which resolves identity across devices and platforms.

A session needs at least one page view, screen view, or page ping event. Events copied by the web plugin include these. Events that arrive only through the Destination Function don't have Snowplow sessions, so those users appear in these tables after you move that platform to native tracking in Part 2.

### Build an audience in CustomerLake and activate it

This step takes one audience from definition to activation, using [Braze](https://www.braze.com) as the example destination. It follows the blueprint [Running Databricks CustomerLake on Snowplow data](https://snowplow.io/resources/blueprint-running-databricks-customerlake-on-snowplow-data), which has screenshots of each CustomerLake screen. The screenshots here come from a demo workspace, so the entity, attribute, and audience names differ from the ones you'll create.

The example audience is lapsed engaged users: known users who had at least three engaged sessions and haven't visited for 30 days. You'll send it to Braze for a win-back campaign. It uses sessions and engagement only, which the parallel run already collects. You don't need custom event properties for it.

1. Give CustomerLake access to the Snowplow tables:
    1. In Databricks, create a catalog and a [SQL warehouse](https://docs.databricks.com/aws/en/compute/sql-warehouse/) for CustomerLake's own data. Your Snowplow tables stay where they are.
    2. Grant CustomerLake access to `snowplow_unified_users` and `snowplow_unified_sessions`. The CustomerLake documentation lists the grants.
    3. Keep the column descriptions in Unity Catalog. CustomerLake uses them to understand the data. The Snowplow dbt packages can write their field descriptions to the modeled tables.

2. Define the customer entity. In CustomerLake, an entity is the thing you market to, such as a customer, and each row in its table is one customer. This is different from a Snowplow [entity](/docs/fundamentals/entities/index.md) attached to an event.
    1. Create a table with one row per `stitched_user_id`. Aggregate `snowplow_unified_users` to that level, because one person can have several anonymous identifiers.
    2. In CustomerLake, define the customer entity on that table, keyed on `stitched_user_id`.
    3. Relate `snowplow_unified_sessions` to the customer entity on `stitched_user_id`.

    ![Databricks CustomerLake, a Users entity with its related tables shown as a diagram and the columns of the users table listed beside it](images/customerlake-entity-tables.png)

    *A customer entity in CustomerLake, with its related tables.*

3. Define attributes. Attributes are what audiences filter on. You can describe an attribute in natural language or write it in SQL. Define these on the sessions table:

    | Attribute | Definition |
    | --- | --- |
    | Engaged sessions | `count(*) where is_engaged` |
    | Last seen | Most recent `end_tstamp` |
    | Days since last visit | `datediff(current_date, end_tstamp)` on the most recent session |

    ![Databricks CustomerLake, a new attribute created from a natural language prompt, with the Genie assistant's explanation, a name and description, and the distribution of values](images/customerlake-attribute.png)

    *An attribute created from a plain-language prompt, with CustomerLake's explanation of what it built and the spread of values.*

4. Build the audience:
    1. Create an audience on the customer entity.
    2. Describe it: "known users with at least three engaged sessions who haven't visited in the last 30 days". You can also add the two filters in the audience builder.
    3. Check the rules that CustomerLake generates before you save. The rules run, not the description.
    4. Check the audience size against a count from SQL.

    ![Databricks CustomerLake, an audience page showing the audience size, its size over time, and the conditions that define it](images/customerlake-audience.png)

    *An audience page: its size, its size over time, and the rules that define it.*

5. Sync the audience to Braze:
    1. In CustomerLake, set up a connection to Braze, and create a new sync.
    2. Configure the sync: choose **User properties** or **Cohort memberships**, and map the customer entity's user ID to the identifier Braze uses for the same user.
    3. Run the sync, manually or on a schedule. Match the schedule to how often your dbt models refresh. An audience is only as fresh as the tables behind it.

    ![Databricks CustomerLake, the New connector page listing destinations, with Braze among them](images/customerlake-connector-braze.png)

    *Braze in the list of destinations you can sync an audience to.*

    ![Databricks CustomerLake, a completed sync run showing the sync flow from an audience to a destination, all steps completed, and every record synced successfully](images/customerlake-sync-success.png)

    *A completed sync run. This example syncs to Google Ads; check the same summary for your Braze sync.*

The audience arrives in Braze for segmentation. Message content and campaign timing stay in Braze.

### Decide whether to go ahead

Segment is still running and nothing has been removed, so this is a safe point to stop and review. These questions may help:

- Do the Snowplow and Segment datasets match closely enough for you, with each difference from the reconciliation explained?
- Did the audience reach your destination with the people you expected?
- Does your team have what it needs in Databricks to build the audiences it uses today?

If you're happy with the answers, continue to [Part 2](/docs/migration-guides/segment-to-customerlake/full-migration/index.md).

</Steps>

## Troubleshooting

If events don't reach the `events` table, check each source in turn:

- On any platform, check for [failed events](/docs/fundamentals/failed-events/index.md) in Console. An event that doesn't match its schema fails validation and doesn't reach the `events` table. Every adapter event fails until the `external_event` and `external_identity` schemas are in production. See [Monitoring](/docs/monitoring/index.md).
- On web, open the [Snowplow Inspector](/docs/testing/snowplow-inspector/index.md) browser extension on a page with the plugin. It shows each Snowplow event the page sends. If no events appear, an ad blocker or consent tool is stopping analytics.js. If the first page view is missing, the plugin was registered inside `analytics.ready()`.
- On mobile and server-side sources, check that the Destination Function is connected to the source and has the right `collectorUrl`.

To do more in CustomerLake, the [blueprint](https://snowplow.io/resources/blueprint-running-databricks-customerlake-on-snowplow-data) has a library of starting audiences for acquisition, retention, and suppression, and syncs to advertising platforms. To move the audiences you use in Segment Engage, the blueprint describes how CustomerLake can create an attribute definition from a screenshot of an audience definition in another tool. Databricks describes CustomerLake's agents and identity resolution in the [Beta announcement](https://www.databricks.com/blog/customerlake-beta) and on the [CustomerLake product page](https://www.databricks.com/product/customerlake-cdp).
