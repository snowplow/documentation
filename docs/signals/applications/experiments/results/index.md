---
title: "Read Signals experiment results in Console"
sidebar_position: 25
sidebar_label: "Read results"
description: "Read a Signals experiment's results in Snowplow Console: users entered, the traffic split, each goal's change against the control, and when Signals calls a winner."
keywords: ["signals experiments", "a/b testing", "experiment results", "winner", "p-value", "sample ratio mismatch"]
date: "2026-12-03"
content_type: how-to
---

:::note[Preview]
Signals experiments are in preview. Console screens and behavior can change.
:::

Signals measures each goal in your warehouse, and shows the results on the experiment's **Results** tab in Console. Goal results update every hour. For each variant, you get the change against the control, the range it likely falls in, and, for the primary goal, its p-value.

Signals uses a sequential test, so the results stay valid however often you check them. Still, wait for Console to call a winner before you act: early numbers swing on noise, so a variant that looks ahead in the first days often isn't.

## Before you begin

You'll need a running, stopped, or finished experiment that users have entered. To create one, see [Create and run an experiment](/docs/signals/applications/experiments/create/index.md).

## Read the results

<Steps>

### Check who entered

Go to **Experiments** in the Console navigation, and open the experiment. The **Results** tab opens first.

**Users entered** updates live. **Split** compares how many users each variant got with the weights you set. If the split is further off than chance explains, Console shows **Sample ratio mismatch**: something is assigning or counting users unevenly, for example a variant that fails to render and loses its exposures. Console calls no winner while the split is off. Find the cause before you trust the rest of the results.

### Read the primary goal

The primary goal decides the experiment. For each variant, the table shows:

* **Users**: users counted for the goal
* **Value**: the variant's conversion rate, count, or sum per user
* **Change** and **Likely range**: the change against the control, and the range that holds the true change with 95% confidence. Use the **Relative** and **Absolute** toggle to switch between a percentage and the raw difference. A green range is the winner, red is likely worse than the control, and grey is no call yet.
* **p-value**: how likely a change at least this large would be if the variant made no difference

Console calls a winner once the experiment has run for seven full days, when a variant improves on the control with a p-value below 0.05 on the latest full day, in UTC. With more than one variant, the 0.05 is split between them, so with two variants, each needs a p-value below 0.025. If an experiment runs for less than seven days, or ends without a variant meeting that bar, it has no winner.

A variant without a comparison shows why:

* Not enough data: a variant is compared once both it and the control have a total above zero, and one of them reaches the minimum total that Console shows. The progress bar shows how close it is.
* No variation: every user in the control or the variant has the same value, for example all converted. This usually means the goal matches every user, or none.

Below the table, the chart shows users entered per day, and the primary goal's value for each variant at the end of each day.

### Check the other goals

**Other goals** shows the secondary goals in the same way, without p-values. They're for context, not the decision: with several goals, one can look better by chance, so Console calls no winner on them. **Possible harm** marks a variant whose whole likely range is below zero, so it's probably making that goal worse.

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
