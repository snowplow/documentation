---
title: "Read Signals experiment results in Console"
sidebar_position: 25
sidebar_label: "Read results"
description: "Read a Signals experiment's results in Snowplow Console: users entered, the traffic split, each goal's change against the control, and when Signals calls a winner."
keywords: ["signals experiments", "a/b testing", "experiment results", "winner", "sample ratio mismatch", "bayesian"]
date: "2026-12-03"
content_type: how-to
---

:::note[Preview]
Signals experiments are in preview. Console screens and behavior can change.
:::

Signals measures each goal in your warehouse, and shows the results on the experiment's **Results** tab in Console. Goal results update every hour. The statistics are Bayesian: for each variant, you get the likely change against the control and the chance the variant is better.

Wait for Console to call a winner before you act. Early numbers swing on noise, so a variant that looks ahead in the first days often isn't.

## Before you begin

You'll need a running, stopped, or finished experiment that users have entered. To create one, see [Create and run an experiment](/docs/signals/applications/experiments/create/index.md).

## Read the results

<Steps>

### Check who entered

Go to **Signals** > **Experiments** and open the experiment. The **Results** tab opens first.

**Users entered** updates live. **Split** compares how many users each variant got with the weights you set. If the split is off, Console shows **Sample ratio mismatch**: something is sending users to variants unevenly, for example a variant that fails to render and loses its exposures. Find the cause before you trust the rest of the results.

### Read the primary goal

The primary goal decides the experiment. For each variant, the table shows:

* **Users**: users counted for the goal
* **Value**: the variant's conversion rate, count, or sum per user
* **Change** and **Likely range**: the change against the control, and the range that holds the true change with 95% probability. Use the **Relative** and **Absolute** toggle to switch between a percentage and the raw difference.
* **Chance better**: the probability that the variant beats the control

Console calls a winner when a variant's chance of beating the control reaches 95%, once the experiment has run for at least seven days.

A variant without a comparison shows why:

* Not enough data: a variant is compared once both it and the control have a total above zero, and one of them reaches the minimum total that Console shows. The progress bar shows how close it is.
* No variation: every user in the control or the variant has the same value, for example all converted. This usually means the goal matches every user, or none.

### Check the other goals

**Other goals** shows the secondary goals in the same way. **Possible harm** marks a variant whose whole likely range is below zero, so it's probably making that goal worse.

For a goal with a window, select **Only count users whose goal window has closed** to leave out users who still have time to convert.

</Steps>

## How results are counted

Each user counts from their first exposure, in the variant they saw first. Goal events before the exposure don't count. The change is adjusted for each user's behavior in the 14 days before exposure, which narrows the likely range for returning users.

When you stop or finish an experiment, measurement ends. Its results cover the events loaded up to the last hourly refresh before it ended.

To end the experiment once you've read the results, see [Stop, finish, or delete an experiment](/docs/signals/applications/experiments/create/index.md#stop-finish-or-delete-an-experiment).

```mdx-code-block
import SignalsFreeTier from "@site/docs/reusable/signals-free-tier/_index.md"

<SignalsFreeTier/>
```
