---
title: "Replace Segment with native Snowplow tracking and switch Segment off"
sidebar_label: "Part 2: Full migration"
sidebar_position: 2
description: "Replace your Segment tracking with native Snowplow tracking, optionally resolve identities with Snowplow Identities, move your destinations to Databricks CustomerLake and Snowplow, and switch Segment off."
keywords: ["Segment", "Databricks", "CustomerLake", "migration", "native tracking", "Snowplow Identities"]
date: "2026-12-02"
content_type: how-to
---

This is Part 2 of the [Segment to Snowplow and Databricks CustomerLake migration](/docs/migration-guides/segment-to-customerlake/index.md). It replaces your Segment tracking with native Snowplow tracking. At the end of it, nothing depends on Segment and you can switch it off.

Native tracking gives each of your custom events its own schema, with all its properties, and [entities](/docs/fundamentals/entities/index.md) you can reuse across events. It also removes the limits of the Segment adapter, which only works while Segment is running and doesn't copy custom properties.

## Before you begin

You need:

- The parallel run from [Part 1](/docs/migration-guides/segment-to-customerlake/parallel-run/index.md) in place, with the reconciliation differences explained.
- A coding agent with the Snowplow plugin installed, if you want the agent to do the tracking design and code changes. See [Set up your coding agent](/docs/migration-guides/segment-to-customerlake/parallel-run/index.md#set-up-your-coding-agent).

## Steps

Work through these steps one platform at a time. Segment keeps running until the last step.

<Steps>

### Move to native Snowplow tracking

Replace the adapter with native tracking on each platform:

1. List what you track today. Use two sources together: your Segment [Tracking Plans](https://www.twilio.com/docs/segment/protocols/tracking-plan/create), exported as JSON with the [Segment Public API](https://www.twilio.com/docs/segment/api/public-api), and a scan of your codebase for every Segment call. The codebase shows events that aren't in a Tracking Plan. With your agent, ask it to scan the repository and list every Segment call with its event name and properties.
2. Design Snowplow [tracking plans](/docs/fundamentals/tracking-plans/index.md) from that list, using built-in Snowplow events where they fit. With your agent, ask it to propose the tracking plans and, once you approve them, create them in your account. Coding agents don't design good tracking on their own. The Snowplow skills give the agent Snowplow's tracking design guidance. A person who knows what the data means should review the proposal. To do it yourself, use the call-by-call mapping in [Segment to Snowplow](/docs/migration-guides/segment/index.md) and [create the data structures](/docs/event-studio/data-structures/create/index.md) in Console.
3. Replace the tracking, one platform at a time, in the same order as in Part 1:

   | Platform | Replace | With |
   | --- | --- | --- |
   | Web | analytics.js calls | The [web tracker](/docs/sources/web-trackers/index.md). If analytics.js loads through [Google Tag Manager](https://tagmanager.google.com), use the [Snowplow GTM templates](/docs/sources/google-tag-manager/index.md) and keep your data layer. |
   | Mobile apps | Segment mobile SDK calls | The [native mobile trackers](/docs/sources/mobile-trackers/index.md) for iOS and Android, or the React Native or Flutter tracker |
   | Server-side and other sources | Segment server library calls | A [server-side tracker](/docs/sources/index.md) for your language |

4. On each platform, start with the events that arrive as `external_event`. Page views, ecommerce events, site searches, and identify calls already arrive as standard Snowplow events.
5. Test with [Snowplow Micro](/docs/testing/snowplow-micro/index.md) before you release.
6. When native tracking is live on a platform, remove the adapter for that platform so that events aren't sent twice.
7. Repeat the [data checks](/docs/migration-guides/segment-to-customerlake/parallel-run/index.md#check-that-data-is-flowing) and the [reconciliation](/docs/migration-guides/segment-to-customerlake/parallel-run/index.md#reconcile-segment-and-snowplow-data-in-databricks) from Part 1 on the native events.

These pages have the detail:

- [Segment to Snowplow](/docs/migration-guides/segment/index.md) has the call-by-call mapping, including `identify`, `group`, and `alias`.
- [Move to native Snowplow tracking](/docs/signals/data-sources/existing-analytics/move-to-native-tracking/index.md) shows how to replace one event at a time and stop the adapter from forwarding it.
- [Snowtype](/docs/event-studio/implement-tracking/index.md) generates typed tracking code from your tracking plans.

### Optional: resolve identities with Snowplow Identities

If you use [identity resolution in Segment Unify](https://www.twilio.com/docs/segment/unify/identity-resolution), [Snowplow Identities](/docs/identities/index.md) gives you the equivalent in Databricks: one ID for each person across devices and logins. It resolves identity in real time in the Snowplow pipeline and adds a Snowplow ID to each event.

You can skip this step if session stitching from the [Unified Digital dbt package](/docs/modeling-your-data/modeling-your-data-with-dbt/dbt-models/dbt-unified-data-model/index.md) covers your needs. Session stitching joins a visitor's activity before login to their user ID, on one browser or device.

Identities is a paid add-on. It's available on Snowplow Cloud, and on Private Managed Cloud on AWS and GCP.

Use this table to carry your Segment identity resolution settings across:

| If Segment is set up like this | Do this in Snowplow Identities |
| --- | --- |
| `user_id` and `anonymous_id` are identifiers. These are Segment defaults. | Keep `user_id` and `domain_userid`. Console adds both for you. |
| `user_id` has a limit of 1, so two user IDs never merge into one profile. This is the Segment default. | Keep `user_id` marked as **Unique**. Console selects this for you. Events with different `user_id` values never merge, even on a shared device. One identifier can be unique. |
| `email` is an identifier. | Add an identifier on an event property that holds a hashed email address, captured at sign-in. |
| Device identifiers such as `ios.id` or `android.id` are identifiers. | Keep the Apple IDFV and Android app set ID identifiers. Console adds both for you. |
| You added custom identifiers from a trait or property. | Add an identifier on the matching event property. Identities can read any field in the event. |
| You block values such as `null`, `-1`, or `anonymous`. | Identities has no blocked values setting. Check that your tracking doesn't send placeholder values in the fields you use as identifiers. |
| You set limits above 1 on other identifiers, or rely on identifier priority to resolve conflicts. | Identities prevents wrong merges with the unique identifier. Review the profiles that depend on these rules before you switch. |

Each identifier also has a [time to live](/docs/identities/concepts/time-to-live/index.md). A value that hasn't appeared in an event for 180 days is removed by default. Change this for each identifier if your users return less often.

To set up Identities:

1. In [Snowplow Console](https://console.snowplowanalytics.com), select **Identities** in the sidebar, then **Configure for** your pipeline. See [Configure and manage Identities](/docs/identities/configuration/index.md).
2. Console opens with five identifiers already filled in. Adjust them using the table, and select **Add identifier** for any others. Read [Choosing identifiers](/docs/identities/configuration/choosing-identifiers/index.md) first, because your choice affects resolution quality and cost.
3. Install the [Identities dbt package](/docs/modeling-your-data/modeling-your-data-with-dbt/dbt-models/dbt-identities-data-model/index.md). It supports Databricks and builds the identity mapping tables.
4. In CustomerLake, key the customer entity on the Snowplow ID in place of `stitched_user_id`.

![Snowplow Console, the Configure identities page with five identifiers filled in, user_id marked as unique, and a time to live of 180 days on each](images/console-identities-configure.png)

*Identities in Console, with the five default identifiers and a 180-day time to live on each.*

### Move destinations and switch off Segment

Once native tracking is live on every platform, move the remaining destinations and switch Segment off:

1. Replace audience destinations with CustomerLake syncs.
2. Replace event-stream destinations with Snowplow [event forwarding](/docs/destinations/forwarding-events/integrations/index.md). Event forwarding is a paid add-on. Pre-built integrations are available for Amplitude, Bloomreach, Braze, Meta Conversions API, and Mixpanel.
3. Point dashboards and data models at the Snowplow tables.
4. Check that it's safe to switch Segment off:
   - Every platform sends native Snowplow events, and no adapter is still running.
   - The reconciliation checks pass on the native events.
   - No dashboard, data model, or audience reads from Segment tables.
   - Every destination you still need receives data from CustomerLake or Snowplow.
5. Remove the Segment tracking code. Keep the Segment sources active for a short period as a fallback.
6. Close your Segment account.

</Steps>

For other ways to migrate, such as starting with native tracking or backfilling historical Segment data, see [Other approaches](/docs/migration-guides/segment-to-customerlake/index.md#other-approaches).
