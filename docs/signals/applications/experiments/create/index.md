---
title: "Create and run a Signals experiment in Console"
sidebar_position: 15
sidebar_label: "Create and run in Console"
description: "Create a Signals experiment in Snowplow Console: choose its attribute key and traffic, set the entry criteria and variants, add goals and check what they match, then start, stop, or finish it."
keywords: ["signals experiments", "a/b testing", "create experiment", "experiment goals", "entry criteria", "traffic allocation", "finish experiment"]
date: "2026-12-03"
content_type: how-to
---

:::note[Preview]
Signals experiments are in preview. Console screens and behavior can change.
:::

You create, start, and end Signals experiments in Snowplow Console, under **Signals** > **Experiments**. An experiment has entry criteria over Signals attributes, two or more variants, and goals that measure whether a variant beats the control. Users enter when they meet the entry criteria, and Signals measures each goal in your warehouse from the user's first exposure.

This page creates the `free_shipping_banner` experiment that the [quickstart](/docs/signals/applications/experiments/index.md) shows on a website.

## Before you begin

You'll need:

* A Snowflake warehouse connection with a Signals schema. Experiments support only Snowflake.
* A published [attribute group](/docs/signals/attributes/attribute-groups/index.md) with the stream attributes your entry criteria use. The group can't be unpublished while the experiment runs.
* The events your goals count, already tracked by your website

## Create the experiment

<Steps>

### Set up details and traffic

Go to **Signals** > **Experiments** and click **Create experiment**. On the **Setup and traffic** step:

* **Name**: your app reads the variant by this name, so it must match what your code passes, for example `free_shipping_banner`. It must be unique among draft and running experiments.
* **Attribute key**: the identifier that gets a variant and is counted in the results. Choose **Device (domain_userid)** to include every browser, logged in or not, or **Logged-in user (user_id)** to count each person once across devices. A `user_id` experiment only includes [logged-in users](/docs/signals/applications/experiments/usage/index.md#run-experiments-on-logged-in-users).
* **Traffic allocation**: the share of users the experiment can draw from. A user is in at most one running experiment per attribute key, so the slider only goes up to the traffic that other running experiments with the same attribute key leave free.

### Set the entry criteria and variants

On the **Entry and variants** step, add the conditions a user must meet to enter, for example `cart_idle_minutes >= 5`. The criteria can only use stream attributes from published attribute groups.

Then add between two and ten variants. The first variant is the control. Your app compares against each variant's key, which can contain letters, numbers, and underscores. For this example, use `control` and `banner`. Weights are whole numbers that add up to 100.

### Add goals

On the **Goals** step, add a primary goal, which decides the result, and up to four secondary goals. For each goal, choose the event and any criteria it must match, then what to measure:

* **Conversion**: whether the user did it at least once
* **Count**: how many times per user
* **Sum of a property**: the total of a numeric property per user, such as order value

To count only events soon after exposure, select **Only count events within**, and set a number of days or hours.

As you edit a goal, Console shows how many events matched it in the last hour, and how many users sent them. If a goal matches nothing, or many events per user, check the event and criteria: a goal is usually one specific action, such as a purchase.

### Review and start

On the **Review** step, check the summary, then click **Start experiment**. Starting reserves the experiment's traffic allocation, so other experiments with the same attribute key can't use it. To start later, click **Save as draft** instead.

The **Use it in your app** card shows the code that reads the variant with the [browser plugin](/docs/signals/applications/experiments/index.md).

### Check that users enter

Open the experiment. **Users entered** on the **Results** tab updates live, by variant. Goal results update from your warehouse every hour.

</Steps>

## Stop, finish, or delete an experiment

Once an experiment is running, you can add goals with **Add goal**, but you can't edit it or its goals. To end it, open the experiment and choose an action:

* **Stop experiment** aborts it. From their next page load, every user gets your app's default, and no new users enter. A stopped experiment can't be restarted.
* **Finish experiment** keeps one variant. Pick the variant every user gets from now on, whether they entered or not. Signals serves it until you delete the experiment, and tracks no exposures for it, so you can leave the experiment code in place until you ship the variant. Finishing doesn't require a winner.
* **Delete** removes a draft, stopped, or finished experiment and its results. Deleting a finished experiment stops serving its variant.

Stopping and finishing both end measurement and free the experiment's traffic. Both ask you to type the experiment name to confirm.

## Troubleshooting

| Message | Fix |
| --- | --- |
| `No traffic is free` | Other running experiments with the same attribute key use all the traffic. Stop or finish one of them, or choose the other attribute key. |
| `This event has never been tracked` | The goal's event isn't in your loaded events. Track it first, or choose another event. |
| `Add a primary goal to start the experiment` | Add a primary goal on the **Goals** step. You can save a draft without one. |

To read the results, see [Read experiment results](/docs/signals/applications/experiments/results/index.md).

```mdx-code-block
import SignalsFreeTier from "@site/docs/reusable/signals-free-tier/_index.md"

<SignalsFreeTier/>
```
