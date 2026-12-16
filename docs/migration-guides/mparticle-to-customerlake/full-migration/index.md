---
title: "Replace mParticle with native Snowplow tracking and switch mParticle off"
sidebar_label: "Part 2: Full migration"
sidebar_position: 2
description: "Replace your mParticle SDKs with native Snowplow tracking on web, mobile, and server, optionally resolve identities with Snowplow Identities, move your connections to Databricks CustomerLake and Snowplow, and switch mParticle off."
keywords: ["mParticle", "IDSync", "Databricks", "CustomerLake", "migration", "native tracking", "Snowplow Identities"]
date: "2026-12-16"
content_type: how-to
---

import SetUpIdentities from '@site/docs/reusable/customerlake-migration/_set-up-identities.md';

This is Part 2 of the [mParticle to Snowplow and Databricks CustomerLake migration](/docs/migration-guides/mparticle-to-customerlake/index.md). It replaces your mParticle SDKs with native Snowplow tracking on every platform. At the end of it, nothing depends on mParticle and you can switch it off.

Native tracking gives each of your custom events its own schema, with all its attributes, and [entities](/docs/fundamentals/entities/index.md) you can reuse across events. It also removes the limits of the mParticle kit, which covers only websites, stops when mParticle does, and doesn't copy most custom attributes.

## Before you begin

You need:

- The parallel run from [Part 1](/docs/migration-guides/mparticle-to-customerlake/parallel-run/index.md) in place, with the reconciliation differences explained. If you're starting here, connect Snowplow to Databricks with the first step of Part 1.
- A list of your active mParticle connections, Rules, audiences, and calculated attributes.
- A mobile release schedule, if you have apps. Replacing the mParticle SDK in an app needs a release, and users on older versions keep sending events to mParticle until they update.
- A coding agent with the Snowplow plugin installed, if you want the agent to do the tracking design and code changes. See [Set up your coding agent](/docs/migration-guides/mparticle-to-customerlake/parallel-run/index.md#set-up-your-coding-agent).

## Steps

Work through these steps one platform at a time. mParticle keeps running until the last step.

<Steps>

### Move to native Snowplow tracking

Replace mParticle with native tracking on each platform:

1. Export your mParticle data plan as JSON. In mParticle, go to **Data Master** > **Data Plans**, open the plan, and download it. See mParticle's [data planning documentation](https://docs.mparticle.com/guides/data-platform/data-planning/). If you don't have a data plan, use a scan of your codebase for every mParticle call. With your agent, ask it to scan the repository and list every mParticle call with its attributes.
2. Design Snowplow [tracking plans](/docs/fundamentals/tracking-plans/index.md) from the data plan, using built-in Snowplow events where they fit. With your agent, attach the exported file and ask it to propose the tracking plans and, once you approve them, create them in your account. Coding agents don't design good tracking on their own. The Snowplow skills give the agent Snowplow's tracking design guidance. A person who knows what the data means should review the proposal. To do it yourself, [create the data structures](/docs/event-studio/data-structures/create/index.md) in Console.
3. Replace the calls, one platform at a time. This table has the Snowplow equivalent of each type of call:

   | mParticle call | Snowplow equivalent |
   | --- | --- |
   | `logPageView` on web | A [page view](/docs/sources/web-trackers/tracking-events/page-views/index.md) |
   | `logScreen` on iOS and Android | A [screen view](/docs/sources/mobile-trackers/tracking-events/screen-tracking/index.md) |
   | `logEvent` | A [self-describing event](/docs/fundamentals/events/index.md#self-describing-events) with its own schema |
   | `eCommerce.logProductAction`, promotions, and impressions on web. `MPCommerceEvent` on iOS. `CommerceEvent` on Android. | [Ecommerce events](/docs/sources/web-trackers/tracking-events/ecommerce/index.md) |
   | `Identity.login` and `Identity.logout` | Set or clear the [user ID](/docs/sources/web-trackers/tracking-events/index.md#business-user-id) |
   | `setUserAttribute` | A user entity on the events that need it, or a table in Databricks loaded from the system that holds the value |
   | `setConsentState` | [Consent events](/docs/sources/web-trackers/tracking-events/consent-gdpr/index.md) |

4. Use the tracker for each platform:

   | Platform | Tracker |
   | --- | --- |
   | Web | The [JavaScript tracker](/docs/sources/web-trackers/index.md) |
   | Mobile apps | The [native mobile trackers](/docs/sources/mobile-trackers/index.md) for iOS and Android, or the React Native or Flutter tracker |
   | Server-side sources | A [server-side tracker](/docs/sources/index.md) for your language |

5. Test with [Snowplow Micro](/docs/testing/snowplow-micro/index.md) before you release.
6. When native tracking is live on your website, remove the mParticle kit so that events aren't sent twice. Keep the mParticle SDK in place until the last step.
7. Repeat the [data checks](/docs/migration-guides/mparticle-to-customerlake/parallel-run/index.md#check-that-data-is-flowing) and the [reconciliation](/docs/migration-guides/mparticle-to-customerlake/parallel-run/index.md#reconcile-mparticle-and-snowplow-data-in-databricks) from Part 1 on the native events. mParticle's identifiers aren't on native events, so compare daily totals and transaction IDs.

[Snowtype](/docs/event-studio/implement-tracking/index.md) generates typed tracking code from your tracking plans for each platform.

### Optional: resolve identities with Snowplow Identities

If you use mParticle [IDSync](https://docs.mparticle.com/guides/customer-360/idsync/components/) to build one profile for each person, [Snowplow Identities](/docs/identities/index.md) gives you one ID for each person across devices and logins in Databricks. It resolves identity in real time in the Snowplow pipeline and adds a Snowplow ID to each event.

You can skip this step if session stitching from the [Unified Digital dbt package](/docs/modeling-your-data/modeling-your-data-with-dbt/dbt-models/dbt-unified-data-model/index.md) covers your needs. Session stitching joins a visitor's activity before login to their user ID, on one browser or device.

Identities is a paid add-on. It's available on Snowplow Cloud, and on Private Managed Cloud on AWS and GCP.

Use this table to carry your IDSync settings across:

| If mParticle is set up like this | Do this in Snowplow Identities |
| --- | --- |
| Customer ID is the [login ID and a unique ID](https://docs.mparticle.com/guides/customer-360/idsync/user-data/). | Send it as `user_id` and keep it marked as **Unique**, so two customers never merge. Console selects this for you. One identifier can be unique. |
| Email is in your identity priority. | Add an identifier on an event property that holds a hashed email address, captured at sign-in. |
| Device IDs, such as the IDFV, link app activity. | Keep the Apple IDFV and Android app set ID identifiers. Console adds both for you. |
| You use the `other` identity types. | Add an identifier on the matching event property. Identities can read any field in the event. |
| You use the profile link or profile isolation strategy, which keeps anonymous activity apart from known users. | Review this before you turn Identities on. Identities links anonymous activity to the user who logs in. |
| You rely on identity priority to resolve conflicts. | Identities doesn't choose between matching profiles by priority. It prevents wrong merges with the unique identifier. |

Each identifier also has a [time to live](/docs/identities/concepts/time-to-live/index.md). A value that hasn't appeared in an event for 180 days is removed by default. Change this for each identifier if your users return less often.

MPIDs don't carry over to Snowplow IDs. If other systems store the MPID, export a table that maps each MPID to a customer ID while you still have access to mParticle.

<SetUpIdentities />

### Move connections and switch off mParticle

Once native tracking is live on every platform, move what still reads from mParticle and switch it off:

1. Replace mParticle audience connections with CustomerLake syncs, and rebuild the calculated attributes they use as CustomerLake attributes.
2. Replace event connections with Snowplow [event forwarding](/docs/destinations/forwarding-events/integrations/index.md). It's a paid add-on with a list of pre-built integrations.
3. Rebuild each Rule you still need as an [enrichment](/docs/pipeline/enrichments/index.md) or in your data models.
4. Check that it's safe to switch off:
   - Every platform sends native Snowplow events, and the mParticle kit is removed.
   - Few enough app users are still on versions that send events to mParticle.
   - The reconciliation checks pass on the native events.
   - No dashboard, data model, or audience reads from mParticle tables.
   - Every destination you still need receives data from CustomerLake or Snowplow.
5. Export the mParticle history you want to keep. Ask mParticle how long it keeps your data after your contract ends.
6. Set each mParticle connection to inactive and keep the workspace for a short period as a fallback. Deleting a workspace removes its data and connection settings, and you can't undo it.
7. Remove the mParticle SDKs from your website, apps, and servers. Do this before your mParticle contract ends, because code that reads the current mParticle user can fail when mParticle's servers no longer respond.
8. Check the result. Open your main pages with your browser's network panel and confirm that they send no mParticle requests. Then confirm that native events from every platform still arrive in the `events` table.

</Steps>

For other ways to migrate, such as starting with native tracking, see [Other approaches](/docs/migration-guides/mparticle-to-customerlake/index.md#other-approaches).
