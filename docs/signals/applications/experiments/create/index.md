---
title: "Create and run a Signals experiment in Console"
sidebar_position: 15
sidebar_label: "Create and run in Console"
description: "Create a Signals experiment in Snowplow Console: choose its attribute key and traffic, pick who enters and the variants, add goals and check what they match, then start, stop, or finish it."
keywords: ["signals experiments", "a/b testing", "create experiment", "experiment goals", "entry conditions", "traffic allocation", "finish experiment"]
date: "2026-12-03"
content_type: how-to
---

:::note[Preview]
Signals experiments are in preview. Console screens and behavior can change.
:::

You create, start, and end Signals experiments on the **Experiments** page in Snowplow Console. An experiment has entry conditions that pick who enters, two or more variants, and goals that measure whether a variant beats the control. Users enter when they meet the entry conditions, and Signals measures each goal in your warehouse from the user's first exposure.

You pick the entry conditions from a list, such as the landing page or purchases in the last 30 days. You don't need to create an attribute group first: while the experiment runs, Signals calculates what the conditions need, and deletes it when the experiment ends.

This page creates the `free_shipping_banner` experiment that the [quickstart](/docs/signals/applications/experiments/index.md) shows on a website.

## Before you begin

You'll need:

* A Signals deployment, with a Snowflake warehouse connection that has a Signals schema. Experiments support only Snowflake.
* The events your entry conditions and goals use, already tracked by your website

## Create the experiment

<Steps>

### Set up details and traffic

Go to **Experiments** in the Console navigation, and click **Create experiment**. On the **Setup and traffic** step:

* **Name**: your app reads the variant by this name, so it must match what your code passes, for example `free_shipping_banner`. It must be unique among draft and running experiments.
* **Description**: optional. State your hypothesis here, for example "A free shipping banner on sale pages increases purchases".
* **Attribute key**: what gets a variant and is counted in the results. Choose **Browser** to include every browser, logged in or not, or **Logged-in user (user_id)** to count each person once across devices. A `user_id` experiment only includes [logged-in users](/docs/signals/applications/experiments/usage/index.md#run-experiments-on-logged-in-users). The attribute key can't change once the experiment starts.
* **Traffic allocation**: the share of all browsers, or logged-in users, that the experiment can draw from. A user is in at most one running experiment per attribute key, so the slider only goes up to the traffic that other running experiments with the same attribute key leave free.

### Pick who enters

On the **Entry and variants** step, under **Who enters**, click **Add condition** and choose what users must meet to enter. Choose **All of** or **Any of** to combine conditions, and group conditions to combine both. For this example, choose **This visit** > **Landing page**, then **starts with** and `/sale`.

| Category | Conditions |
| --- | --- |
| **This visit** | Landing page, current page, referrer, traffic source type, campaign (source, medium, or name), country or region, browser language, new or returning visitor, and App ID |
| **Behaviour in this visit** | Did an event (at least once, at least N times, fewer than N times, or not at all), viewed a page matching a path, page views, and the total or largest value of an event property |
| **About the user** | Logged in, and a property from your user entity, such as plan or tier |
| **Last N days** | Did an event (at least once, or at least N times), and the total or largest value of an event property, over the last 1 to 90 days |
| **Your attributes** | Attributes from your own published [attribute groups](/docs/signals/attributes/attribute-groups/index.md) |

**Last N days** conditions read history that Signals loads from your warehouse when the experiment starts. Console shows how long that can take. Because the history can be incomplete at first, these conditions only test for at least a value, never for less.

An experiment can use up to 20 different conditions, not counting your own attributes. "Didn't do an event" and "Did an event fewer than N times" need another condition that must be true. In a **Logged-in user** experiment, **Logged in** and **New or returning visitor** aren't available. If you use your own attributes, their attribute groups can't be unpublished while the experiment runs.

Most conditions apply as the page loads, so a user sees their variant on the page where they meet them. Conditions marked **After first event**, such as traffic source type, country or region, and attributes the browser can't calculate, apply once the visit's first event reaches Signals, usually a few seconds after landing. The user sees your default on that first page load. Traffic source type needs the [referer parser enrichment](/docs/pipeline/enrichments/available-enrichments/referrer-parser-enrichment/index.md), and country or region the [IP lookup enrichment](/docs/pipeline/enrichments/available-enrichments/ip-lookup-enrichment/index.md).

**Estimated reach** runs the conditions against the last 7 days of events in your warehouse, and shows how many users matched, and how many would enter each variant in the first week at this allocation. If few would enter, Console warns you. Reach isn't estimated yet when the conditions mix **This visit** or **Behaviour in this visit** with conditions about the browser or user.

### Set the variants

Under **Variants**, add between two and ten variants. The first variant is the control. Your app compares against each variant's key, which can contain letters, numbers, and underscores. For this example, use `control` and `banner`. Weights are whole numbers that add up to 100.

### Add goals

On the **Goals** step, add a primary goal, which decides the result, and up to four secondary goals. For each goal, choose the event and any properties it must match, then what to measure:

* **Conversion**: whether the user did it at least once
* **Count**: how many times per user
* **Sum of a property**: the total of a numeric property per user, such as order value

To count only events soon after exposure, select **Only count events within**, and set a number of days or hours.

As you edit a goal, Console shows how many events matched it in the last hour, and how many users sent them. If a goal matches nothing, or many events per user, check the event and its properties: a goal is usually one specific action, such as a purchase.

### Review and start

On the **Review** step, check the summary, then click **Start experiment**. Starting reserves the experiment's traffic allocation, so other experiments with the same attribute key can't use it. To start later, click **Save as draft** instead.

The **Use it in your app** card shows the code that reads the variant with the [browser plugin](/docs/signals/applications/experiments/index.md).

### Check that users enter

Open the experiment. **Users entered** on the **Results** tab updates live. Goal results update from your warehouse every hour.

To see a variant on your site before users do, click **Preview variant**. Console builds a link that forces the variant in your browser tab. The link works only where your site [allows URL overrides](/docs/signals/applications/experiments/usage/index.md#check-a-variant-before-users-see-it).

</Steps>

## Stop, finish, or delete an experiment

Once an experiment is running, you can add goals with **Add goal**, but you can't edit it or its goals. To end it, open the experiment and choose an action:

* **Stop experiment** aborts it. From their next page load, every user gets your app's default, and no new users enter. A stopped experiment can't be restarted. To run it again, create a new one.
* **Finish experiment** keeps one variant. Pick the variant every user gets from now on, whether they entered or not. Signals serves it until you delete the experiment, and tracks no exposures for it, so you can leave the experiment code in place until you ship the variant. Finishing doesn't wait for a winner.
* **Delete** removes a draft, stopped, or finished experiment and its results. Deleting a finished experiment stops serving its variant.

Stopping and finishing both end measurement and free the experiment's traffic. Results collected so far stay available. Both ask you to type the experiment name to confirm.

## Troubleshooting

| Message | Fix |
| --- | --- |
| `No traffic is free` | Other running experiments with the same attribute key use all the traffic. Stop or finish one of them, or choose the other attribute key. |
| `Use at most 20 different conditions, not counting your own attributes` | Remove conditions until 20 or fewer are left |
| `Add a primary goal to start the experiment` | Add a primary goal on the **Goals** step. You can save a draft without one. |
| `This event has never been tracked` | The goal's event isn't in your loaded events. Track it first, or choose another event. |
| `The experiment didn't start` | Read the reason under the message. For example, Signals refuses to start an experiment while the deployment has no room for more attributes, or while the stored values of a previous experiment's conditions are still being deleted. |

To read the results, see [Read experiment results](/docs/signals/applications/experiments/results/index.md).

```mdx-code-block
import SignalsFreeTier from "@site/docs/reusable/signals-free-tier/_index.md"

<SignalsFreeTier/>
```
