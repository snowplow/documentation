---
title: "Run Snowplow in parallel with Adobe and activate a first CustomerLake audience"
sidebar_label: "Part 1: Parallel run"
sidebar_position: 1
description: "Copy your existing Adobe Web SDK or AppMeasurement events into Snowplow without changing your tracking calls, check the data in Databricks against Adobe, and activate a first audience from Databricks CustomerLake."
keywords: ["Adobe Analytics", "Adobe Web SDK", "AppMeasurement", "Databricks", "CustomerLake", "migration", "parallel run"]
date: "2026-12-16"
content_type: how-to
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import SetUpCodingAgent from '@site/docs/reusable/customerlake-migration/_set-up-coding-agent.md';
import ConnectDatabricks from '@site/docs/reusable/customerlake-migration/_connect-databricks.md';
import ModelTheData from '@site/docs/reusable/customerlake-migration/_model-the-data.md';
import BuildAudience from '@site/docs/reusable/customerlake-migration/_build-audience.md';

This is Part 1 of the [Adobe to Snowplow and Databricks CustomerLake migration](/docs/migration-guides/adobe-to-customerlake/index.md). It sets up a parallel run without changing your tracking calls.

By the end of this part, your Adobe events are flowing into Databricks through Snowplow, you've checked them against your Adobe data, and one audience is live in a destination. Your Adobe reports and audiences don't change, and Adobe keeps running throughout.

## Before you begin

You need:

- A Snowplow account. If you already run Snowplow, use your existing pipeline. If you don't, you can start with the [free trial](/docs/get-started/free-trial/index.md). It gives you a hosted pipeline for 14 days at no cost, so you can compare Snowplow and CustomerLake with your current setup before you commit. The trial is capped at around 20 events per second, allows one warehouse or lake destination, and doesn't support first-party tracking on your own domain. Use it with a staging site or a share of your traffic. [Contact sales](https://console.snowplowanalytics.com/contact-us) to extend it.
- A Databricks workspace with [Unity Catalog](https://docs.databricks.com/aws/en/data-governance/unity-catalog/). The Snowplow Streaming Loader uses Lakeflow, which needs a Premium Databricks account.
- CustomerLake enabled in your workspace. CustomerLake is in [Beta](https://www.databricks.com/blog/customerlake-beta). To get access, contact your Databricks account team.
- Access to change your Adobe setup: the [Tags](https://experienceleague.adobe.com/en/docs/experience-platform/tags/home) property, or the page code that configures the Web SDK or AppMeasurement.
- A list of the fields that hold the user ID, plan, account ID, and search term: XDM paths for the Web SDK, or eVars, props, and events for AppMeasurement. Your [solution design reference](https://experienceleague.adobe.com/en/docs/analytics/implementation/prepare/solution-design) should have them. The adapter reads only the fields you name.

<SetUpCodingAgent />

## Steps

Work through these steps in order. Each one builds on the data from the step before.

<Steps>

<ConnectDatabricks />

### Copy your Adobe events into Snowplow

Use the [Adobe adapter](/docs/signals/data-sources/existing-analytics/tools/adobe/index.md) to send a copy of each Adobe event to Snowplow. Your existing `sendEvent`, `s.t()`, and `s.tl()` calls stay as they are.

Check which Adobe library your site uses. Open your browser's developer console on one of your pages:

- If `window.alloy` is a function, your site uses the Web SDK. Some sites give it a different name.
- If `window.s_gi` is a function, or the page sends requests to a URL that contains `/b/ss/`, your site uses AppMeasurement.

If your site runs both, set up one of them. Setting up both copies each event twice.

<Tabs groupId="adobe-library" queryString>
<TabItem value="web-sdk" label="Web SDK" default>

With your agent, open the repository that configures the Web SDK and ask:

```txt
Use the Snowplow existing-analytics skill to send our Adobe Web SDK
events to Snowplow with the onBeforeEventSend callback. Test against my
Console development environment first.
```

The agent does three things:

1. It creates the [`external_event`](https://github.com/snowplow/skills/blob/main/plugins/snowplow/skills/existing-analytics/references/schemas/external_event.json) and [`external_identity`](https://github.com/snowplow/skills/blob/main/plugins/snowplow/skills/existing-analytics/references/schemas/external_identity.json) schemas in your Snowplow account, under your vendor.
2. It adds the [Snowplow JavaScript tracker](/docs/sources/web-trackers/index.md) and the adapter scripts to your site, and asks you for your XDM field paths. It then adds an [`onBeforeEventSend`](https://experienceleague.adobe.com/en/docs/experience-platform/web-sdk/commands/configure/onbeforeeventsend) callback to your Web SDK configuration.
3. It sends test events to your development environment and checks that none failed.

The agent creates the schemas in your development environment only. You promote them to production in [Check that data is flowing](#check-that-data-is-flowing), before real traffic flows.

To do it yourself, follow [Set up the Web SDK callback](/docs/signals/data-sources/existing-analytics/tools/adobe/index.md#set-up-the-web-sdk-callback).

If you deploy the Web SDK with Tags, the code goes in the **Adobe Experience Platform Web SDK** extension settings, and you publish the library yourself. The agent gives you the code to paste.

</TabItem>
<TabItem value="appmeasurement" label="AppMeasurement">

With your agent, open the repository that configures AppMeasurement and ask:

```txt
Use the Snowplow existing-analytics skill to send our Adobe Analytics
events to Snowplow with the AppMeasurement callback. Test against my
Console development environment first.
```

The agent creates the [`external_event`](https://github.com/snowplow/skills/blob/main/plugins/snowplow/skills/existing-analytics/references/schemas/external_event.json) and [`external_identity`](https://github.com/snowplow/skills/blob/main/plugins/snowplow/skills/existing-analytics/references/schemas/external_identity.json) schemas in your development environment, adds the [Snowplow JavaScript tracker](/docs/sources/web-trackers/index.md) and the adapter scripts to your site, and registers a callback with [`registerPreTrackCallback`](https://experienceleague.adobe.com/en/docs/analytics/implementation/vars/functions/registerpretrackcallback). It asks you which eVars, props, and events hold your user ID, plan, account ID, and search term.

To do it yourself, follow [AppMeasurement callback](/docs/signals/data-sources/existing-analytics/tools/adobe/index.md#appmeasurement-callback).

If you deploy AppMeasurement with Tags, the code goes in the **Adobe Analytics** extension's custom code, and you publish the library yourself.

Two things differ from your Adobe reports on this route:

- A page view that also carries a commerce event, such as `purchase` or `prodView`, arrives in Snowplow as the ecommerce event only, with no separate `page_view` event. Adobe counts it as both.
- A product view with no price in `s.products` arrives with a price of `0`.

</TabItem>
<TabItem value="event-forwarding" label="Mobile apps and event forwarding">

Events from the Adobe Mobile SDK reach Snowplow through [event forwarding](https://experienceleague.adobe.com/en/docs/experience-platform/tags/event-forwarding/overview), which runs a rule on Adobe's servers for each event that reaches the Edge Network. Adobe includes event forwarding with Real-Time CDP Connections, Prime, and Ultimate. If your contract doesn't include it, leave your apps until you move them to native tracking in [Part 2](/docs/migration-guides/adobe-to-customerlake/full-migration/index.md).

With your agent, ask:

```txt
Use the Snowplow existing-analytics skill to send our Adobe events to
Snowplow with event forwarding. Give me the data element code and the
rule settings to add in Adobe.
```

To do it yourself, follow [Event forwarding](/docs/signals/data-sources/existing-analytics/tools/adobe/index.md#event-forwarding).

Events on this route arrive later. They have no Snowplow sessions, and the Adobe ECID becomes the Snowplow `domain_userid`.

Don't use event forwarding for a website that already uses the Web SDK callback. The same events would arrive twice.

</TabItem>
</Tabs>

:::note[Test in your own Adobe property before you go live]
The adapter is tested in a browser with Web SDK 2.37.1 and AppMeasurement 2.27.0, with Adobe's servers simulated. The event forwarding code is tested outside Adobe. Neither is tested in a live Tags or event forwarding property. Test against your development environment before you publish a library that sends real traffic.
:::

This is how Adobe events arrive in Snowplow:

| Adobe event | Snowplow event |
| --- | --- |
| Web SDK `web.webpagedetails.pageViews`, or `s.t()` with no commerce event | `page_view` |
| Web SDK `commerce.productViews`, `commerce.productListAdds`, `commerce.productListRemovals`, `commerce.checkouts`, and `commerce.purchases`, or the AppMeasurement events `prodView`, `scAdd`, `scRemove`, `scCheckout`, and `purchase` | `snowplow_ecommerce_action`, with product, cart, checkout step, and transaction entities |
| A Web SDK event with a `siteSearch.query` field, or your AppMeasurement search event | `site_search` |
| Web SDK `userAccount.login` with a `CRMID` identity, or an `s.tl()` call that sets your user ID eVar | `identify`, with the user ID only |
| Everything else, including link clicks and your own event types | `external_event`, with the Adobe event type or link name |

See [Event mapping](/docs/signals/data-sources/existing-analytics/how-it-works/event-mapping/index.md?analytics-tool=adobe#map-events-from-each-tool) for every field.

If an order has no currency or order ID, the adapter fills in `USD` and `unknown`. Set both in your Adobe implementation before you compare revenue.

Every event carries an `external_identity` entity with the Adobe ECID in `anonymous_id`. Your authenticated user ID, from the `CRMID` identity or your user ID eVar, becomes the Snowplow `user_id`. The adapter sends it unchanged, so if it's an email address, the email address reaches your Snowplow tables.

An `external_event` has a fixed set of fields, such as a value, a currency, an item ID, a search term, and a plan. Other XDM fields, eVars, and props aren't copied. The adapter also sees each event as the page sent it, before Adobe applies eVar persistence, processing rules, or bot filtering. You get your custom fields back when you move that event to native tracking in [Part 2](/docs/migration-guides/adobe-to-customerlake/full-migration/index.md).

The tracker sets its own cookies when it loads. Load the adapter only after your consent tool allows analytics. See [Privacy and consent](/docs/signals/data-sources/existing-analytics/how-it-works/privacy-and-consent/index.md).

The adapter runs inside Adobe's libraries and stops when you remove them. Because of this limit, use the adapter to run Snowplow in parallel with Adobe and validate the approach before you replace your Adobe tracking with native Snowplow tracking.

### Check that data is flowing

With your agent, ask:

```txt
What's the status of my Snowplow pipeline, and are there any failed
events in the last 24 hours?
```

To check yourself, work in this order for each library you set up:

1. Send test events to your development environment. It's a test Collector, separate from your pipeline, that keeps the events it receives for seven days so that you can check them before real traffic flows. Every trial includes one. On other accounts, [create one](/docs/testing/snowplow-micro/console/index.md) under **Settings** > **Workspaces**.

   In [Snowplow Console](https://console.snowplowanalytics.com), go to **Pipelines** and select your development environment. Its page shows the Collector endpoint. Use it as the `collector` value in the adapter's shared script, or in the event forwarding rule.
2. Send a page view, a product view, a purchase, and a login, then select **Open dashboard**. The dashboard lists each test event with its status, application ID, and event name.
3. Check that Adobe still receives every event, with the [Adobe Experience Platform Debugger](https://experienceleague.adobe.com/en/docs/experience-platform/debugger/home).
4. Promote the `external_event` and `external_identity` schemas to production. Until you do, every event the adapter sends to your pipeline fails validation, page views included. Ask your agent:

   ```txt
   Promote the external_event and external_identity schemas to production.
   ```

   To do it yourself, in Console go to **Data structures**, open each schema, and select **Migrate to production**. You need the **Edit on production** permission. See [Test, promote, and publish](/docs/event-studio/test-and-publish/index.md).
5. When the test events look right and the schemas are in production, point the adapter at your pipeline's Collector and publish the change.
6. In the Databricks [SQL editor](https://docs.databricks.com/aws/en/compute/sql-warehouse/), count the events loaded today:

   ```sql
   SELECT event_name, COUNT(*) AS events
   FROM snowplow.events
   WHERE DATE(collector_tstamp) = CURRENT_DATE()
   GROUP BY 1
   ORDER BY 2 DESC;
   ```

If events are missing, see [Troubleshooting](#troubleshooting).

### Reconcile Adobe and Snowplow data in Databricks

Run both systems in parallel and compare the two datasets in the same Databricks workspace:

1. Load your Adobe data into Databricks. The source depends on the Adobe product you use:
    - Adobe Analytics: [create a data feed](https://experienceleague.adobe.com/en/docs/analytics/export/analytics-data-feed/create-feed) to cloud storage with the columns `hit_time_gmt`, `mcvisid`, `page_event`, `post_event_list`, `purchaseid`, `duplicate_purchase`, `exclude_hit`, and `hit_source`. Load the `hit_data` files into a table, for example with [Auto Loader](https://docs.databricks.com/aws/en/ingestion/cloud-object-storage/auto-loader/).
    - Real-Time CDP Prime or Ultimate, or Customer Journey Analytics: [export the event dataset](https://experienceleague.adobe.com/en/docs/experience-platform/destinations/ui/activate/export-datasets) to cloud storage and load it the same way.
2. Compare daily counts for each event type.
3. Compare visitors. Adobe and the browser adapter don't share an event ID, so match on the ECID. In a data feed, the ECID is in `mcvisid`. This query lists Adobe visitors with no Snowplow events on the same day:

   ```sql
   WITH snowplow_visitors AS (
     SELECT DISTINCT ei.anonymous_id AS ecid
     FROM snowplow.events
     LATERAL VIEW EXPLODE(contexts_com_example_external_identity_1) t AS ei
     WHERE DATE(collector_tstamp) = DATE'2026-12-01'
   )
   SELECT a.mcvisid, COUNT(*) AS hits
   FROM adobe.hit_data a
   LEFT ANTI JOIN snowplow_visitors s ON a.mcvisid = s.ecid
   WHERE DATE(TIMESTAMP_SECONDS(CAST(a.hit_time_gmt AS BIGINT))) = DATE'2026-12-01'
     AND a.exclude_hit = 0
     AND a.hit_source NOT IN (5, 7, 8, 9)
   GROUP BY a.mcvisid
   ORDER BY hits DESC;
   ```

   Replace `com_example` in the column name with your own vendor. The query assumes your Databricks session time zone is UTC. The last two conditions leave out hits that Adobe excludes from reporting and rows that didn't come from a page or app.

4. Compare orders by order ID and total revenue for the same day. In a data feed, the order ID is in `purchaseid`. Leave out the hits that `duplicate_purchase` flags, because Adobe doesn't count them.
5. Explain each difference. Start with the [failed events table](/docs/monitoring/exploring-failed-events/index.md), which shows events that Snowplow rejected because they didn't match their schema.

The two datasets won't match exactly. Explain each difference before you accept it:

| Cause | What you'll see | How to check |
| --- | --- | --- |
| Commerce events on AppMeasurement page views | Fewer page views in Snowplow on product and order confirmation pages | Add the ecommerce events on those pages to the page views |
| Adobe bot rules and exclusions | More events in Snowplow | Compare by browser, and check the `exclude_hit` values in the data feed |
| Schema validation | Fewer events in Snowplow for one event type | Query the failed events table |
| Missing currency or order ID | Orders in Snowplow with `USD` or `unknown` | Filter on those values, and fix the Adobe implementation |
| Ad blockers and consent | Small differences in both directions | Compare by browser, and check when each library loads relative to consent |
| Different time zones | Events falling on different days around midnight | Snowplow's `collector_tstamp` is in UTC. Adobe's `date_time` is in the report suite's time zone, so use `hit_time_gmt`. |
| Different session definitions | Adobe visits and Snowplow sessions differ while event counts match | Compare events and visitors first, then sessions |

<ModelTheData />

[Part 2](/docs/migration-guides/adobe-to-customerlake/full-migration/index.md) describes [Snowplow Identities](/docs/identities/index.md), which resolves identity across devices and platforms.

A session needs at least one page view, screen view, or page ping event. Events copied by the Web SDK and AppMeasurement callbacks include these. Events that arrive only through event forwarding don't have Snowplow sessions, so those users appear in these tables after you move that platform to native tracking in Part 2.

<BuildAudience />

### Decide whether to go ahead

Adobe is still running and nothing has been removed, so this is a safe point to stop and review. These questions may help:

- Do the Snowplow and Adobe datasets match closely enough for you, with each difference from the reconciliation explained?
- Did the audience reach your destination with the people you expected?
- Does your team have what it needs in Databricks to build the audiences and reports it uses today?
- Which Adobe products will you keep, and what data does each of them need?

If you're happy with the answers, continue to [Part 2](/docs/migration-guides/adobe-to-customerlake/full-migration/index.md).

</Steps>

## Troubleshooting

If events don't reach the `events` table, or Adobe data changes after you add the adapter, check these causes:

- Every adapter event fails validation: the `external_event` and `external_identity` schemas aren't in production. Check for [failed events](/docs/fundamentals/failed-events/index.md) in Console. See [Monitoring](/docs/monitoring/index.md).
- No Snowplow events leave the page: open the [Snowplow Inspector](/docs/testing/snowplow-inspector/index.md) browser extension on a page with the adapter. If it shows nothing, an ad blocker or consent tool is stopping the scripts.
- Adobe stops receiving an event: the callback is throwing an error or returning `false`. Keep the `try` and `catch` from the setup code, and return nothing.
- The first events on a page are missing: the adapter's shared script loaded after the Adobe library sent them. Load the shared script first.
- Events arrive with no `anonymous_id` in `external_identity`: the ECID wasn't available within five seconds. Check the [`getIdentity` call](/docs/signals/data-sources/existing-analytics/tools/adobe/index.md#read-the-ecid).
- Each event arrives twice: the site runs both the Web SDK and AppMeasurement callbacks, or a callback and event forwarding. Keep one.

To do more in CustomerLake, the [blueprint](https://snowplow.io/resources/blueprint-running-databricks-customerlake-on-snowplow-data) has a library of starting audiences for acquisition, retention, and suppression, and syncs to advertising platforms. It also describes how CustomerLake can create an attribute definition from a screenshot of an audience definition in another tool, which you can use to move your Real-Time CDP audiences.
