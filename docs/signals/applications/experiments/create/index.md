---
title: "Create and run a Signals experiment in Console"
sidebar_position: 15
sidebar_label: "Create and run in Console"
description: "Create a Signals experiment in Snowplow Console: choose its attribute key and traffic, pick who enters and the variants, add goals, preview each variant, then start, stop, or finish it."
keywords: ["signals experiments", "a/b testing", "create experiment", "targeting", "experiment goals", "traffic allocation", "finish experiment"]
date: "2026-12-03"
content_type: how-to
---

:::note[Preview]
Signals experiments are in preview. Console screens and behavior can change.
:::

You create and run Signals experiments on the **Experiments** page in Snowplow Console. You don't need an attribute group first: Signals calculates what the entry conditions need while the experiment runs.

This page creates the `free_shipping_banner` experiment from the [quickstart](/docs/signals/applications/experiments/index.md).

## Before you begin

You'll need:

* A Signals deployment with a Snowflake warehouse connection that has a Signals schema. Experiments support only Snowflake.
* The events your entry conditions and goals use, already tracked

## Create the experiment

<Steps>

### Set up details and traffic

Go to **Experiments** and click **Create experiment**. On the **Setup and traffic** step, set:

| Field | What it does |
| --- | --- |
| **Name** | Your app reads the variant by this name, for example `free_shipping_banner`. Unique among draft and running experiments. |
| **Description** | Optional. Your hypothesis. |
| **Attribute key** | Who gets a variant and is counted. **Browser** includes everyone. **Logged-in user (user_id)** counts each person once across devices, and only includes [logged-in users](/docs/signals/applications/experiments/usage/index.md#logged-in-users). |
| **Traffic allocation** | The share of browsers, or logged-in users, the experiment can draw from |

A user is in at most one running experiment per attribute key. Running experiments with the same attribute key never share traffic.

### Pick who enters

On the **Entry and variants** step, under **Who enters**, click **Add condition**. Combine conditions with **All of** or **Any of**, and group them to mix both. For this example, choose **This visit** > **Landing page** > **starts with** `/sale`.

| Category | Conditions |
| --- | --- |
| **This visit** | Landing page, current page, referrer, traffic source type, campaign, country or region, browser language, new or returning visitor, App ID |
| **Behaviour in this visit** | Did an event (at least once, at least N times, fewer than N times, or not at all), viewed a page, page views, total or largest value of a property |
| **About the user** | Logged in, user property such as plan or tier |
| **Last N days** | Did an event (at least once, or at least N times), total or largest value of a property, over 1 to 90 days |
| **Your attributes** | Attributes from your published [attribute groups](/docs/signals/attributes/attribute-groups/index.md) |

Limits and notes:

* Up to 20 different conditions, not counting your own attributes
* "Didn't do an event" and "fewer than N times" need another condition that must be true
* Conditions marked **After first event**, such as country, show the variant a few seconds after landing, not on the first page load. Traffic source type needs the [referer parser enrichment](/docs/pipeline/enrichments/available-enrichments/referrer-parser-enrichment/index.md), and country or region the [IP lookup enrichment](/docs/pipeline/enrichments/available-enrichments/ip-lookup-enrichment/index.md).
* **Last N days** history loads from your warehouse when the experiment starts, so these conditions only test "at least"
* Your own attribute groups can't be unpublished while the experiment runs

**Estimated reach** shows how many users matched the conditions in the last 7 days, and how many would enter each variant in the first week. Console calls a winner only after seven full days, and most goals need thousands of users per variant. If reach is low, widen the conditions or raise the allocation.

### Set the variants

Under **Variants**, add two to ten variants. The first is the control. Keys use letters, numbers, and underscores, for example `control` and `banner`. Weights are whole numbers that add up to 100.

### Add goals

On the **Goals** step, add one primary goal, which decides the result, and up to four secondary goals. Choose the event, any properties it must match, and what to measure:

| Measure | Per user |
| --- | --- |
| **Conversion** | Whether they did it at least once |
| **Count** | How many times they did it |
| **Sum of a property** | The total of a numeric property, such as order value |

To count only events soon after exposure, set **Only count events within**.

Console shows how many events matched the goal in the last hour. If it matches nothing, or many events per user, check the event: a goal is usually one action, such as a purchase.

### Preview each variant

On the **Review** step, click **Save as draft**. Add the code from the **Use it in your app** card to your site.

Open the draft and click **Preview variant** to open your site with a variant forced in your tab. Check every variant, including the control. The link works where your site [allows URL overrides](/docs/signals/applications/experiments/usage/index.md#test-a-variant).

### Start the experiment

Click **Continue editing**, go to **Review**, and click **Start experiment**. Starting reserves the traffic allocation. A running experiment can't be edited, but you can add goals with **Add goal**.

**Users entered** on the **Results** tab updates live. Goal results update every hour.

</Steps>

## Stop, finish, or delete an experiment

Open the experiment and choose an action. Each applies from the user's next page load.

| Action | What users get | Use it to |
| --- | --- | --- |
| **Stop experiment** | Your app's default | Abort. A stopped experiment can't be restarted. |
| **Finish experiment** | The variant you pick, whether they entered or not, with no exposures tracked | Ship a variant before you change your code. Finishing doesn't wait for a winner. |
| **Delete** | Your app's default | Remove a draft, stopped, or finished experiment and its results |

Stopping and finishing end measurement, free the traffic, and keep the results.

## Troubleshooting

| Message | Fix |
| --- | --- |
| `No traffic is free` | Stop or finish another experiment with the same attribute key, or use the other key |
| `Use at most 20 different conditions, not counting your own attributes` | Remove conditions |
| `This event has never been tracked` | Track the goal's event first, or choose another |
| `Add a primary goal to start the experiment` | Add a primary goal on the **Goals** step |
| `The experiment didn't start` | Read the reason below it. For example, the deployment has no room for more attributes, or a previous experiment's data is still being deleted. |

To read the results, see [Read experiment results](/docs/signals/applications/experiments/results/index.md).

```mdx-code-block
import SignalsFreeTier from "@site/docs/reusable/signals-free-tier/_index.md"

<SignalsFreeTier/>
```
