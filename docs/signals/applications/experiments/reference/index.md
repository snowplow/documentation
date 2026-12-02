---
title: "Signals experiments browser API reference"
sidebar_position: 30
sidebar_label: "API reference"
description: "Reference for the Signals experiments functions in the Signals browser plugin: loadExperiments, getExperimentVariant, isLoadingExperiments, onExperimentsChange, overrideExperiment, clearExperimentOverrides, the useExperimentVariant React hook, and the experiment_exposure event."
keywords: ["signals experiments api", "loadExperiments", "getExperimentVariant", "isLoadingExperiments", "onExperimentsChange", "useExperimentVariant", "overrideExperiment", "clearExperimentOverrides", "experiment_exposure"]
date: "2026-11-27"
content_type: reference
---

:::note[Preview]
Signals experiments are in preview. The browser plugin's experiments API can change between versions.
:::

{/* TODO: add the minimum plugin version, with <AppliesTo>, once the release with experiments is published. */}

The experiments functions are exported from `@snowplow/signals-browser-plugin`, and the React hook from `@snowplow/signals-browser-plugin/react`. To set them up, follow the [quickstart](/docs/signals/applications/experiments/index.md).

## Parameters

Call `loadExperiments()` once per page, then read variants with `getExperimentVariant()` or the React hook.

### Functions

| Function | Returns |
| --- | --- |
| `loadExperiments(options)` | A promise that resolves once the user's assignments have loaded, failed, or taken longer than `timeoutMs`. It never rejects. Assignments that arrive after `timeoutMs` still apply, and `onExperimentsChange()` listeners run. Calling it again with the same options doesn't load again, unless the previous load failed or the user's `domain_userid` or `user_id` has changed, for example after login. |
| `getExperimentVariant(name)` | The variant key the user has in the experiment called `name`, or `null` when they aren't in it, or while `isLoadingExperiments()` is `true`. When it returns a variant, it tracks an `experiment_exposure` event, once per page view. For a finished experiment, it returns the variant the experiment serves to everyone, and tracks nothing. With an override set, it returns the forced variant, and tracks nothing. `name` must match the experiment's name in Signals exactly. |
| `isLoadingExperiments()` | `true` on the browser's first page with experiments, until the assignments load. Never `true` for longer than `timeoutMs`. |
| `onExperimentsChange(listener)` | A function that removes the listener. `listener` runs with no arguments when the user's assignments or `isLoadingExperiments()` change: when the assignments load, when the wait times out, when the user enters an experiment while on the page, when they log in or out, or when an override changes. |
| `overrideExperiment(name, variant)` | Nothing. Forces `getExperimentVariant(name)` to return `variant` on this browser, even when the user isn't in the experiment, until the browser tab closes. Pass `null` as `variant` to clear the override. Tracks no exposure. See [Check a variant before users see it](/docs/signals/applications/experiments/usage/index.md#check-a-variant-before-users-see-it). |
| `clearExperimentOverrides()` | Nothing. Clears every override set with `overrideExperiment()` or the page URL. |

### Options for `loadExperiments()`

<ParamTable>
  <Param name="endpoint" type="string" required>
    Your Signals API URL, from the **Signals** > **Overview** page in Console.
  </Param>
  <Param name="timeoutMs" type="number" required={false} default={1500}>
    How long to wait for the user's assignments, in milliseconds.
  </Param>
  <Param name="tracker" type="string" required={false}>
    The name of the tracker to use, as passed to `newTracker()`. Defaults to the first tracker with `SignalsPlugin()`.
  </Param>
  <Param name="allowUrlOverrides" type="boolean" required={false} default={false}>
    Whether to read overrides from the page URL, as `?sp_experiment=<name>:<variant>`. Repeat the parameter for more experiments, and leave the variant empty to clear one. Turn it on only where visitors can't follow a shared link, for example on a staging site.
  </Param>
</ParamTable>

### React hook

`useExperimentVariant(name)` returns the experiment's state for the current user, and re-renders the component when it changes. It needs React 18 or later.

| Property | Type | Description |
| --- | --- | --- |
| `variant` | `string \| null` | The value of `getExperimentVariant(name)` |
| `loading` | `boolean` | The value of `isLoadingExperiments()`, or `false` once there's a variant, for example from an override |

On the server, the hook returns `{ variant: null, loading: true }`. It only works with the plugin installed from npm, not with a plugin loaded from the CDN with `sp.js`.

### Tracked event

`getExperimentVariant()` and `useExperimentVariant()` track an `experiment_exposure` [self-describing event](/docs/fundamentals/events/index.md#self-describing-events) the first time they return a variant on each page view, except for a finished experiment's served variant and for overrides. They track it with the tracker that loaded the experiments.

{/* TODO: switch this table to the SchemaProperties component once the schema is published to Iglu Central. */}

| Property | Description |
| --- | --- |
| `experiment_id` | The experiment's ID in Signals |
| `experiment` | The experiment's name, as your app passed it to `getExperimentVariant()` or `useExperimentVariant()` |
| `variant` | The variant key the user saw |

## Example

This example waits up to 1000 ms for the assignments, using the tracker named `sp1`, then shows the variant:

```javascript
import { newTracker } from '@snowplow/browser-tracker';
import {
  SignalsPlugin,
  loadExperiments,
  getExperimentVariant,
  onExperimentsChange,
} from '@snowplow/signals-browser-plugin';

newTracker('sp1', '{{collector_url}}', {
  appId: 'my-app',
  plugins: [SignalsPlugin()],
});

function renderHeader() {
  if (getExperimentVariant('free_shipping_banner') === 'banner') {
    showFreeShippingBanner();
  } else {
    showDefaultHeader();
  }
}

await loadExperiments({
  endpoint: '000000000000.signals.snowplowanalytics.com',
  timeoutMs: 1000,
  tracker: 'sp1',
});

renderHeader();
onExperimentsChange(renderHeader);
```

```mdx-code-block
import SignalsFreeTier from "@site/docs/reusable/signals-free-tier/_index.md"

<SignalsFreeTier/>
```
