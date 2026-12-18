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

A Signals experiment is an A/B test that users enter when they meet its entry conditions, such as landing on a sale page. Each user who enters gets one variant, and keeps it while the experiment runs. Your website reads the variant with the Signals browser plugin.

This guide uses an experiment named `free_shipping_banner`, with the variants `control` and `banner`, that users enter when they land on a page under `/sale`.

## Before you begin

You'll need:

* A running experiment. See [Create and run an experiment](/docs/signals/applications/experiments/create/index.md).
* The Snowplow [browser tracker](/docs/sources/web-trackers/index.md), version 4.9.0 or later, installed from npm
* Your Signals API URL, from **Signals** > **Overview** in Console

## Add experiments to your website

<Steps>

### Install the plugin

{/* TODO: confirm the version that ships browser entry and server-rendered pages before release. 0.4.0-rc.1 has experiments without them. */}

Install the [Signals browser plugin](https://www.npmjs.com/package/@snowplow/signals-browser-plugin), version 0.4.0 or later:

```bash
npm install @snowplow/signals-browser-plugin
```

### Load experiments

Add `SignalsPlugin()` to your tracker, then call `loadExperiments()` on every page, right after you create the tracker:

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

<Tabs groupId="experiments-framework" queryString>
<TabItem value="javascript" label="JavaScript" default>

`getExperimentVariant()` returns the user's variant key, or `null` when they aren't in the experiment. Register your render function with `onExperimentsChange()`, so it runs again when the variant arrives:

```javascript
import {
  getExperimentVariant,
  isLoadingExperiment,
  onExperimentsChange,
} from '@snowplow/signals-browser-plugin';

function renderHeader() {
  const variant = getExperimentVariant('free_shipping_banner');
  if (variant === null && isLoadingExperiment('free_shipping_banner')) {
    showHeaderPlaceholder(); // first visit only
  } else if (variant === 'banner') {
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

`useExperimentVariant()` returns the variant, and re-renders when it arrives. It needs React 18 or later. Create the tracker and call `loadExperiments()` outside your components.

```jsx
import { useExperimentVariant } from '@snowplow/signals-browser-plugin/react';

function Header() {
  const { variant, loading } = useExperimentVariant('free_shipping_banner');

  if (loading) return <HeaderPlaceholder />; // first visit only
  return variant === 'banner' ? <FreeShippingBanner /> : <DefaultHeader />;
}
```

</TabItem>
</Tabs>

Reading the variant tracks an `experiment_exposure` event, once per page view. Read it only where the variant is shown, and the same way for every variant, including `control`.

To avoid the placeholder, see [Avoid flicker](/docs/signals/applications/experiments/usage/index.md#avoid-flicker).

### Check that it works

Open a page under `/sale` in a private browser window. You should see your variant without reloading.

In [Snowplow Inspector](/docs/testing/snowplow-inspector/index.md), look for an `experiment_exposure` event with the experiment name and your variant.

</Steps>

## Troubleshooting

| Console message | Fix |
| --- | --- |
| `loadExperiments: no tracker has activated SignalsPlugin` | Add `SignalsPlugin()` to the tracker, and create the tracker before calling `loadExperiments()` |
| `No domain_userid (anonymous tracking?); no experiments to load` | Expected with [anonymous tracking](/docs/sources/web-trackers/anonymous-tracking/index.md): those users never enter experiments |
| `Local evaluation needs browser tracker 4.9.0 or later; Signals decides entry` | Upgrade the browser tracker. Until then, variants show a page later. |
| `Failed to load experiments` or `Failed to load the experiments config` | Check that `endpoint` is your Signals API URL |

If `getExperimentVariant()` returns `null` with no message, check that:

* The name matches the experiment's name in Signals exactly, including case
* The experiment is running
* You aren't in another running experiment with the same attribute key
* You meet the entry conditions. Conditions decided by Signals, such as country, show the variant after the visit's first event.
* For a `user_id` experiment, your app calls `setUserId()` before `loadExperiments()`

For single-page apps, logged-in users, and testing a variant, see [Use variants in your app](/docs/signals/applications/experiments/usage/index.md).

```mdx-code-block
import SignalsFreeTier from "@site/docs/reusable/signals-free-tier/_index.md"

<SignalsFreeTier/>
```
