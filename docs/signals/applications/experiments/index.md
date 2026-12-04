---
title: "Show Signals experiment variants on your website"
sidebar_position: 10
sidebar_label: "Quickstart"
description: "Add Signals experiments to a website with the Signals browser plugin: load the user's assignments, show their variant, and track the exposure."
keywords: ["signals experiments", "a/b testing", "experiment variant", "browser plugin", "getExperimentVariant", "useExperimentVariant", "react"]
date: "2026-11-27"
content_type: how-to
---

```mdx-code-block
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
```

:::note[Preview]
Signals experiments are in preview. The browser plugin's experiments API can change between versions.
:::

A Signals experiment is an A/B test that users enter when they meet its entry criteria, which are conditions on Signals attributes, such as a cart left idle for five minutes. Each user who enters gets one variant, and keeps it while the experiment runs. Your website reads the user's variant with the Signals browser plugin, and shows it.

This guide uses an experiment named `free_shipping_banner`, with two variants: `control`, which shows the usual header, and `banner`, which shows a free shipping banner. Its attribute key is `domain_userid`, which identifies the browser. For experiments keyed by `user_id`, see [Run experiments on logged-in users](/docs/signals/applications/experiments/usage/index.md#run-experiments-on-logged-in-users).

## Before you begin

You'll need:

* A running experiment. To create one, see [Create and run an experiment](/docs/signals/applications/experiments/create/index.md).
* The Snowplow [browser tracker](/docs/sources/web-trackers/index.md), installed from npm
* Your Signals API URL, from the **Signals** > **Overview** page in Console

## Add experiments to your website

<Steps>

### Install the plugin

Install the [Signals browser plugin](https://www.npmjs.com/package/@snowplow/signals-browser-plugin). Experiments need version 0.4.0 or later:

```bash
npm install @snowplow/signals-browser-plugin
```

### Load the user's assignments

Add `SignalsPlugin()` to your tracker, then call `loadExperiments()` with your Signals API URL. It fetches the user's assignments: the experiments they're in, and their variant in each. Call it once on every page that shows an experiment, as early as you can, for example right after you create the tracker:

```javascript
import { newTracker } from '@snowplow/browser-tracker';
import { SignalsPlugin, loadExperiments } from '@snowplow/signals-browser-plugin';

newTracker('sp1', '{{collector_url}}', {
  appId: 'my-app',
  plugins: [SignalsPlugin()],
});

loadExperiments({ endpoint: '000000000000.signals.snowplowanalytics.com' });
```

### Show the variant

Read the variant where you show it:

<Tabs groupId="experiments-framework" queryString>
<TabItem value="javascript" label="JavaScript" default>

`getExperimentVariant()` takes the experiment's name, exactly as it is in Signals, and returns the user's variant key, or `null` when the user isn't in the experiment. On the user's first visit, `isLoadingExperiments()` is `true` until their assignments load: show a placeholder until then. Call your render function once, then pass it to `onExperimentsChange()`, so that it runs again when the assignments load, or when the user enters the experiment while on the page:

```javascript
import {
  getExperimentVariant,
  isLoadingExperiments,
  onExperimentsChange,
} from '@snowplow/signals-browser-plugin';

function renderHeader() {
  if (isLoadingExperiments()) {
    showHeaderPlaceholder();
  } else if (getExperimentVariant('free_shipping_banner') === 'banner') {
    showFreeShippingBanner();
  } else {
    showDefaultHeader(); // control, or not in the experiment
  }
}

renderHeader();
onExperimentsChange(renderHeader);
```

</TabItem>
<TabItem value="react" label="React">

`useExperimentVariant()` returns the variant, and whether the assignments are still loading. It needs React 18 or later. Create the tracker and call `loadExperiments()` outside your components, as shown in [Load the user's assignments](#load-the-users-assignments).

```jsx
import { useExperimentVariant } from '@snowplow/signals-browser-plugin/react';

function Header() {
  const { variant, loading } = useExperimentVariant('free_shipping_banner');

  if (loading) return <HeaderPlaceholder />;
  return variant === 'banner' ? <FreeShippingBanner /> : <DefaultHeader />;
}
```

The hook re-renders the component when the assignments load, or when the user enters the experiment while on the page.

</TabItem>
</Tabs>

Reading the variant tracks an exposure, once per page view, so it's safe to call on every render. Read it only where the variant is shown, and the same way for every variant, including `control`. Reading it earlier, or only for some variants, skews the results.

### Check that it works

Meet the entry criteria yourself, for example by leaving your cart idle for five minutes, then go to the page that shows the experiment. You should see your variant.

In [Snowplow Inspector](/docs/testing/snowplow-inspector/index.md), look for an `experiment_exposure` event with the experiment name and your variant.

To see a variant without entering the experiment, [force it on your browser](/docs/signals/applications/experiments/usage/index.md#check-a-variant-before-users-see-it).

</Steps>

## Troubleshooting

The plugin logs these messages to the browser console:

| Message | Fix |
| --- | --- |
| `loadExperiments: no tracker has activated SignalsPlugin` | Add `SignalsPlugin()` to the tracker, and create the tracker before you call `loadExperiments()` |
| `No domain_userid (anonymous tracking?); no experiments to load` | Expected when the tracker uses [anonymous tracking](/docs/sources/web-trackers/anonymous-tracking/index.md): users without a `domain_userid` never enter experiments |
| `Failed to load experiments` | Check that `endpoint` is your Signals API URL |

If `getExperimentVariant()` always returns `null` and there's no message, check that:

* The name you pass matches the experiment's name in Signals exactly, including case
* The experiment is running
* For a `user_id` experiment, you're logged in, and your app calls `setUserId()` before `loadExperiments()`
* You aren't already in another running experiment with the same attribute key. A user is in at most one running experiment per attribute key.
* You meet the entry criteria. Users enter on the event that makes the criteria true, or on their next page load if the criteria are already true. Criteria that use `changed` or session-keyed attributes enter users only on an event.

To wait for the assignments before rendering, run experiments on logged-in users, or force a variant on your own browser, see [Use variants in your app](/docs/signals/applications/experiments/usage/index.md). Every function and option is in the [API reference](/docs/signals/applications/experiments/reference/index.md). To see how the variants perform, [read the results](/docs/signals/applications/experiments/results/index.md).

```mdx-code-block
import SignalsFreeTier from "@site/docs/reusable/signals-free-tier/_index.md"

<SignalsFreeTier/>
```
