---
title: "Use Snowplow and Databricks CustomerLake with Salesforce Marketing Cloud"
sidebar_label: "Salesforce Marketing Cloud and CustomerLake"
sidebar_position: 0.8
description: "Plan a move from Salesforce Marketing Cloud data collection, contact data, and segmentation to Snowplow and Databricks CustomerLake: what moves, what stays, how the parts connect, and what order to work in."
keywords: ["Salesforce Marketing Cloud", "SFMC", "Marketing Cloud Engagement", "Databricks", "CustomerLake", "migration", "architecture"]
date: "2026-12-16"
content_type: concept
---

If you use Salesforce Marketing Cloud Engagement and are moving your customer data and audiences to [Databricks CustomerLake](https://www.databricks.com/product/customerlake-cdp), with Snowplow for real-time data collection, this page explains which parts of Marketing Cloud move, which parts stay, and how the parts connect.

This page is a planning guide, not a set of step-by-step instructions. Where a step has its own documentation, this page links to it.

## What moves and why it matters

Marketing Cloud does several jobs. It collects behavior from your website and app, stores contact data, selects audiences, and sends email, SMS, and push messages. Snowplow and CustomerLake replace the first three. They don't send messages. CustomerLake [delivers audiences to the platforms that do](https://docs.databricks.com/aws/en/custmrlke/campaign-agents/), and Marketing Cloud is one of them.

Because Marketing Cloud can receive CustomerLake audiences, you have two options:

- Keep Marketing Cloud for sending. Snowplow collects the data, CustomerLake builds the audiences, and Marketing Cloud receives them and sends the messages. Your journeys, templates, and sender reputation stay where they are.
- Replace Marketing Cloud with another messaging platform. CustomerLake sends audiences to the new platform in place of Marketing Cloud. Moving the journeys, templates, and sending domains is a separate project that you plan with the new platform's vendor.

Start with the first option, even if you plan to replace Marketing Cloud later. It moves the data and the audiences first, without changing what your customers receive. When you change the messaging platform, the audiences are already in CustomerLake, and you point them at a new destination.

This table shows where each part of Marketing Cloud goes:

| In Marketing Cloud | After the move |
| --- | --- |
| Web behavior from the [Collect Tracking Code](https://help.salesforce.com/s/articleView?id=mktg.mc_ctc_collect_code.htm&type=5): page views, carts, and purchases | Snowplow [web tracker](/docs/sources/web-trackers/index.md) events |
| App behavior from the mobile SDK | Snowplow [native mobile tracker](/docs/sources/mobile-trackers/index.md) events |
| Contact data in data extensions and Contact Builder | Tables in Databricks, and the customer entity in CustomerLake |
| Filters and SQL query activities that select audiences | [Audiences in CustomerLake](https://docs.databricks.com/aws/en/custmrlke/campaign-agents/create-audiences) |
| Email sends, opens, clicks, bounces, and unsubscribes | Marketing Cloud still records them, and Databricks keeps a copy for building audiences and reports |
| Email Studio, Journey Builder, and mobile messaging | Stay in Marketing Cloud, or move to another messaging platform |
| Consent and subscription status | Stays in the platform that sends the messages, with a copy in Databricks |

Some Marketing Cloud features depend on its own web and app data. Keep the Collect Tracking Code while you use Einstein Recommendations or journeys that start from cart events. Keep the mobile SDK while you send push messages, because the same SDK receives them.

## How it works

Data moves in a loop between the three products:

```mermaid
flowchart TD
  A["Websites, apps, and servers"] -->|events| B["Snowplow"]
  B -->|"validated events, in real time"| C["Databricks"]
  C --> D["CustomerLake audiences"]
  D -->|"audience sync"| E["Marketing Cloud data extension"]
  E --> F["Journeys and sends"]
  F -->|"sends, opens, clicks, unsubscribes"| C
```

The diagram shows these steps:

1. Snowplow [trackers](/docs/sources/index.md) collect events from your websites, apps, and servers. Snowplow validates each event and the [Databricks Streaming Loader](/docs/destinations/warehouses-lakes/databricks/index.md) loads it into Databricks.
2. The [Unified Digital dbt package](/docs/modeling-your-data/modeling-your-data-with-dbt/dbt-models/dbt-unified-data-model/index.md) turns the events into tables of users and sessions.
3. CustomerLake builds audiences on those tables, together with your other customer data in Databricks.
4. A CustomerLake [sync writes each audience to a data extension](https://docs.databricks.com/aws/en/custmrlke/campaign-agents/deliver-data/marketing/salesforce-marketing-cloud/create-sync) in Marketing Cloud, on demand or on a schedule. The sync adds and updates rows by primary key. It can also [delete people who leave the audience](https://docs.databricks.com/aws/en/custmrlke/campaign-agents/deliver-data/manage-syncs), and you choose whether it does. You can make a new data extension sendable when you create the sync.
5. Marketing Cloud sends messages to the contacts in the data extension. A journey can use a sendable data extension as its [entry source](https://help.salesforce.com/s/articleView?id=mktg.mc_jb_entry_sources.htm&type=5).
6. The Databricks [Salesforce Marketing Cloud connector](https://docs.databricks.com/aws/en/ingestion/lakeflow-connect/sfmc-overview) brings sends, opens, clicks, bounces, and unsubscribes back into Databricks, where audiences and reports can use them.

### Match people across the systems

Marketing Cloud identifies each person by a [Subscriber Key](https://help.salesforce.com/s/articleView?id=mktg.mc_es_subscriber_key.htm&type=5). Snowplow identifies a logged-in person by `user_id`. Set the Snowplow `user_id` to the same value as the Subscriber Key, or keep a table in Databricks that maps one to the other. Every audience sync and every join to the sending data depends on this match.

If your Subscriber Key is an email address, use a mapping table and keep the email address out of your events.

People who click through from an email often aren't logged in. If your Subscriber Key isn't personal data, you can add it to the links in your emails as a query string parameter. The JavaScript tracker can read the parameter and set it as the `user_id`, with [`setUserIdFromLocation`](/docs/sources/web-trackers/tracking-events/index.md#setuseridfromlocation). Session stitching, or [Snowplow Identities](/docs/identities/index.md), then joins the visit to the person's other activity. If someone forwards the email, the new reader's visit is also recorded under the original recipient, so decide whether that's acceptable before you use this method.

## Know the limits

Plan around these limits:

- CustomerLake and the Databricks connector for Marketing Cloud are in [Beta](https://docs.databricks.com/aws/en/release-notes/release-types).
- Audience syncs run on a schedule or on demand. For a message that has to follow an action within seconds, such as a password reset, keep the trigger you have.
- The connector reads one business unit for each connection. It can't read Marketing Cloud data views directly. See the [connector limitations](https://docs.databricks.com/aws/en/ingestion/lakeflow-connect/sfmc-limits).
- Marketing Cloud keeps send and engagement data for a [limited period](https://help.salesforce.com/s/articleView?id=mktg.mc_overview_limits_data_retention.htm&type=5), which is 730 days. Data views cover 180 days. Copy the history you need into Databricks before it expires.
- Snowplow doesn't have an adapter that copies events from the Collect Tracking Code, so you add Snowplow tracking to your site directly.

:::note[Based on vendor documentation]
This architecture comes from the Databricks, Salesforce, and Snowplow documentation. Snowplow hasn't tested it as a whole in a Marketing Cloud account. Try it with one audience and a test data extension before you change a live journey.
:::

## Example

A retailer sends a weekly win-back email from Marketing Cloud. A SQL query activity picks contacts who haven't opened an email in 60 days. It can't see that some of them still browse the website every week.

The retailer moves this one audience first:

1. They [connect Snowplow to Databricks](/docs/migration-guides/segment-to-customerlake/parallel-run/index.md#connect-snowplow-to-databricks) and add [Snowplow web tracking](/docs/sources/web-trackers/index.md), with the Subscriber Key as the `user_id` for logged-in customers. The Collect Tracking Code stays in place.
2. They set up the Databricks connector for Marketing Cloud, and load subscribers, sends, opens, clicks, and unsubscribes.
3. They [model the data and build the audience](/docs/migration-guides/segment-to-customerlake/parallel-run/index.md#model-the-data) in CustomerLake: known customers with no site visits and no email clicks in 60 days, leaving out anyone who unsubscribed.
4. They [connect CustomerLake to Marketing Cloud](https://docs.databricks.com/aws/en/custmrlke/campaign-agents/deliver-data/marketing/salesforce-marketing-cloud/) and sync the audience to a new data extension, with the sync set to delete people who leave the audience.
5. They compare the new audience with the old one, and explain the differences. They send a test message to internal contacts. They also check that a customer who comes back to the site disappears from the data extension after the next sync, and that the journey no longer sends to them.
6. They copy the journey, point the copy at the new data extension, and stop the old journey.

They repeat steps 3 to 6 for each audience. When nothing reads from the old query activities, they remove them. They remove the Collect Tracking Code last, after checking that no recommendation or cart journey uses it.

## Related concepts

These pages cover the parts of this architecture in more detail:

- [Segment to Snowplow and CustomerLake](/docs/migration-guides/segment-to-customerlake/index.md) has full instructions for connecting Databricks, modeling the data, and building a first audience. Those steps are the same for Marketing Cloud customers.
- [Tracking plans](/docs/fundamentals/tracking-plans/index.md) explains how to design the events you collect.
- [Snowplow Identities](/docs/identities/index.md) explains how to resolve one person across devices and logins.
- [Running Databricks CustomerLake on Snowplow data](https://snowplow.io/resources/blueprint-running-databricks-customerlake-on-snowplow-data) describes the architecture and has a library of starting audiences.
