---
title: "Read Signals experiment results in Console"
sidebar_position: 25
sidebar_label: "Read results"
description: "Read a Signals experiment's results in Snowplow Console: users entered, the traffic split, each goal's change against the control, when Signals calls a winner, and what to ship."
keywords: ["signals experiments", "a/b testing", "experiment results", "winner", "p-value", "sample ratio mismatch"]
date: "2026-12-03"
content_type: how-to
---

:::note[Preview]
Signals experiments are in preview. Console screens and behavior can change.
:::

Signals measures each goal in your warehouse, and shows the results on the experiment's **Results** tab. Goal results update every hour. Signals uses a sequential test, so you can check the results as often as you like.

## Before you begin

You'll need a running, stopped, or finished experiment that users have entered. See [Create and run an experiment](/docs/signals/applications/experiments/create/index.md).

## Read the results

<Steps>

### Check who entered

Go to **Experiments** and open the experiment. **Users entered** updates live, and **Split** compares each variant's users with its weight.

If Console shows **Sample ratio mismatch**, users are being assigned or counted unevenly, for example because a variant fails to render. Console calls no winner until the split is fixed.

### Read the primary goal

The primary goal decides the experiment. For each variant:

| Column | Meaning |
| --- | --- |
| **Users** | Users counted for the goal |
| **Value** | Conversion rate, count, or sum per user |
| **Change** | Difference from the control. Toggle **Relative** or **Absolute**. |
| **Likely range** | Where the true change is, with 95% confidence. Green: winner. Red: likely worse than the control. Grey: no call yet. |
| **p-value** | How likely a change at least this large would be if the variant made no difference |

Console calls a winner when, after at least seven full days, a variant improves on the control with a p-value below 0.05 on the latest full day (UTC). With more than one variant, the 0.05 is split between them: two variants each need 0.025.

A variant without a comparison shows why:

* **Not enough data**: compared once it and the control both have a total above zero, and one reaches the minimum Console shows
* **No variation**: every user has the same value, which usually means the goal matches everyone, or no one

The chart below the table shows users entered per day, and the primary goal by variant.

### Check the other goals

**Other goals** shows secondary goals the same way, without a winner. **Possible harm** marks a variant whose whole likely range is below zero.

For a goal with a window, select **Only count users whose goal window has closed** to leave out users who can still convert.

### Decide what to ship

| Result | What to do |
| --- | --- |
| A variant won | **Finish** with that variant, build it into your app, then delete the experiment |
| Possible harm on a goal | Consider stopping the experiment |
| No winner | **Finish** with any variant, including the control, or **Stop** |
| Sample ratio mismatch | Fix the cause before you decide |

See [Stop, finish, or delete an experiment](/docs/signals/applications/experiments/create/index.md#stop-finish-or-delete-an-experiment).

</Steps>

## How results are counted

* Each user counts from their first exposure, in the variant they saw first. Earlier goal events don't count.
* Each user's behavior in the 14 days before exposure adjusts the change, which narrows the likely range for returning users.
* When an experiment stops or finishes, its results cover events loaded up to the last hourly refresh.

```mdx-code-block
import SignalsFreeTier from "@site/docs/reusable/signals-free-tier/_index.md"

<SignalsFreeTier/>
```
