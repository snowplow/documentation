---
title: "Replace Adobe with native Snowplow tracking and switch Adobe data collection off"
sidebar_label: "Part 2: Full migration"
sidebar_position: 2
description: "Replace your Adobe Analytics or Web SDK tracking with native Snowplow tracking, optionally resolve identities with Snowplow Identities, move your destinations to Databricks CustomerLake and Snowplow, and switch Adobe data collection off."
keywords: ["Adobe Analytics", "Adobe Web SDK", "Databricks", "CustomerLake", "migration", "native tracking", "Snowplow Identities"]
date: "2026-12-16"
content_type: how-to
---

import SetUpIdentities from '@site/docs/reusable/customerlake-migration/_set-up-identities.md';

This is Part 2 of the [Adobe to Snowplow and Databricks CustomerLake migration](/docs/migration-guides/adobe-to-customerlake/index.md). It replaces your Adobe tracking with native Snowplow tracking. At the end of it, your customer data and audiences no longer depend on Adobe data collection, and you can switch it off.

Native tracking gives each of your custom events its own schema, with named properties in place of numbered eVars and props, and [entities](/docs/fundamentals/entities/index.md) you can reuse across events. It also removes the limits of the Adobe adapter, which only works while Adobe's libraries are on the page and copies only the fields you map.

## Before you begin

You need:

- The parallel run from [Part 1](/docs/migration-guides/adobe-to-customerlake/parallel-run/index.md) in place, with the reconciliation differences explained.
- A list of the Adobe products you're keeping, such as Adobe Target or Journey Optimizer, and the data each one uses.
- A coding agent with the Snowplow plugin installed, if you want the agent to do the tracking design and code changes. See [Set up your coding agent](/docs/migration-guides/adobe-to-customerlake/parallel-run/index.md#set-up-your-coding-agent).

## Steps

Work through these steps one platform at a time. Adobe keeps running until the last step.

<Steps>

### Move to native Snowplow tracking

Replace the adapter with native tracking on each platform:

1. List what you track today. Use these sources together:
    - Your [solution design reference](https://experienceleague.adobe.com/en/docs/analytics/implementation/prepare/solution-design), which says what each eVar, prop, and event means.
    - Your XDM schemas, if you use the Web SDK. You can [export a schema as JSON](https://experienceleague.adobe.com/en/docs/experience-platform/xdm/ui/export) from Experience Platform.
    - The rules and data elements in your Tags property.
    - A scan of your codebase for every `sendEvent`, `s.t()`, and `s.tl()` call. With your agent, ask it to scan the repository and list every Adobe call with the fields it sets.
2. Design Snowplow [tracking plans](/docs/fundamentals/tracking-plans/index.md) from that list, using built-in Snowplow events where they fit. Give each eVar and prop you still need a name that says what it holds, and group related ones into entities. With your agent, ask it to propose the tracking plans and, once you approve them, create them in your account. Coding agents don't design good tracking on their own. The Snowplow skills give the agent Snowplow's tracking design guidance. A person who knows what the data means should review the proposal. To do it yourself, use the mapping in [Adobe Analytics to Snowplow](/docs/migration-guides/adobe-analytics/index.md#tracking-comparison) and [create the data structures](/docs/event-studio/data-structures/create/index.md) in Console.
3. Replace the tracking, one platform at a time, in the same order as in Part 1:

   | Platform | Replace | With |
   | --- | --- | --- |
   | Web | Web SDK or AppMeasurement calls | The [web tracker](/docs/sources/web-trackers/index.md). If Adobe Tags loads your tracking, see [Tag management](/docs/migration-guides/adobe-analytics/index.md#tag-management) for the options. |
   | Mobile apps | Adobe Mobile SDK calls | The [native mobile trackers](/docs/sources/mobile-trackers/index.md) for iOS and Android, or the React Native or Flutter tracker |
   | Server-side and other sources | Data sent to Adobe from your servers | A [server-side tracker](/docs/sources/index.md) for your language |

4. On each platform, start with the events that arrive as `external_event`. Page views, ecommerce events, site searches, and identify events already arrive as standard Snowplow events.
5. Rebuild the eVar persistence you rely on in your data models. Adobe carries an eVar value forward to later hits. Snowplow records what happened on each event. See [Persistence and scope](/docs/migration-guides/adobe-analytics/index.md#persistence-and-scope).
6. Test with [Snowplow Micro](/docs/testing/snowplow-micro/index.md) before you release.
7. When native tracking is live on a platform, remove the adapter for that platform so that events aren't sent twice.
8. Repeat the [data checks](/docs/migration-guides/adobe-to-customerlake/parallel-run/index.md#check-that-data-is-flowing) and the [reconciliation](/docs/migration-guides/adobe-to-customerlake/parallel-run/index.md#reconcile-adobe-and-snowplow-data-in-databricks) from Part 1 on the native events. The ECID isn't on native events unless you add it, so compare daily totals and order IDs.

These pages have the detail:

- [Adobe Analytics to Snowplow](/docs/migration-guides/adobe-analytics/index.md) compares the two event models and maps each Adobe tracking method.
- [Move to native Snowplow tracking](/docs/signals/data-sources/existing-analytics/move-to-native-tracking/index.md) shows how to replace one event at a time and stop the adapter from forwarding it.
- [Snowtype](/docs/event-studio/implement-tracking/index.md) generates typed tracking code from your tracking plans.

### Optional: resolve identities with Snowplow Identities

If you use identity graphs in Adobe Experience Platform [Identity Service](https://experienceleague.adobe.com/en/docs/experience-platform/identity/features/namespaces), [Snowplow Identities](/docs/identities/index.md) gives you one ID for each person across devices and logins in Databricks. It resolves identity in real time in the Snowplow pipeline and adds a Snowplow ID to each event.

You can skip this step if session stitching from the [Unified Digital dbt package](/docs/modeling-your-data/modeling-your-data-with-dbt/dbt-models/dbt-unified-data-model/index.md) covers your needs. Session stitching joins a visitor's activity before login to their user ID, on one browser or device.

Identities is a paid add-on. It's available on Snowplow Cloud, and on Private Managed Cloud on AWS and GCP.

Use this table to carry your Adobe identity settings across:

| If Adobe is set up like this | Do this in Snowplow Identities |
| --- | --- |
| The ECID identifies the browser or device. | Keep `domain_userid`, the Snowplow equivalent on web. Console adds it for you. |
| A `CRMID` or other person namespace is set as a [unique namespace](https://experienceleague.adobe.com/en/docs/experience-platform/identity/features/identity-graph-linking-rules/overview), so two people never merge into one graph. | Send that ID as `user_id` and keep it marked as **Unique**. Console selects this for you. One identifier can be unique. |
| A hashed email namespace links devices. | Add an identifier on an event property that holds a hashed email address, captured at sign-in. |
| Mobile apps link on a device identifier. | Keep the Apple IDFV and Android app set ID identifiers. Console adds both for you. |
| You added custom namespaces. | Add an identifier on the matching event property. Identities can read any field in the event. |
| You rank namespaces by priority to resolve conflicts. | Identities has no priority ranking. It prevents wrong merges with the unique identifier. Review the profiles that depend on your ranking before you switch. |

Each identifier also has a [time to live](/docs/identities/concepts/time-to-live/index.md). A value that hasn't appeared in an event for 180 days is removed by default. Change this for each identifier if your users return less often.

<SetUpIdentities />

### Move destinations and switch off Adobe data collection

Once native tracking is live on every platform, move what still reads from Adobe and switch the collection off:

1. Replace Real-Time CDP audience destinations with CustomerLake syncs.
2. Replace Adobe event forwarding rules with Snowplow [event forwarding](/docs/destinations/forwarding-events/integrations/index.md). It's a paid add-on with a list of pre-built integrations.
3. Rebuild the Analysis Workspace reports you still need on the Snowplow tables in Databricks.
4. If Adobe Tags also loads other vendors' tags, move them to another tag manager before you remove the Tags library.
5. Check that it's safe to switch the collection off:
   - Every platform sends native Snowplow events, and no adapter is still running.
   - The reconciliation checks pass on the native events.
   - No report, data model, or audience reads from Adobe data.
   - Every destination you still need receives data from CustomerLake or Snowplow.
   - Every Adobe product you're keeping still gets the data it needs.
6. Export the Adobe history you want to keep, for example with a [data feed](https://experienceleague.adobe.com/en/docs/analytics/export/analytics-data-feed/create-feed) for past dates. Do this while you still have access.
7. Remove the Adobe tracking code. Keep your report suites and datastreams in place for a short period as a fallback.
8. Check the result. Open your main pages with the [Adobe Experience Platform Debugger](https://experienceleague.adobe.com/en/docs/experience-platform/debugger/home) and confirm that they send no Adobe requests, apart from those for products you're keeping. Then confirm that native events from every platform still arrive in the `events` table.

</Steps>

For other ways to migrate, such as starting with native tracking, see [Other approaches](/docs/migration-guides/adobe-to-customerlake/index.md#other-approaches).
