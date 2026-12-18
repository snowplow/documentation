---
title: "Signals experiments browser API reference"
sidebar_position: 30
sidebar_label: "API reference"
description: "Reference for the Signals experiments functions in the Signals browser plugin: loadExperiments, getExperimentVariant, isLoadingExperiment, isLoadingExperiments, onExperimentsChange, overrideExperiment, clearExperimentOverrides, the useExperimentVariant React hook, and the experiment_exposure event."
keywords: ["signals experiments api", "loadExperiments", "getExperimentVariant", "isLoadingExperiment", "isLoadingExperiments", "onExperimentsChange", "useExperimentVariant", "overrideExperiment", "clearExperimentOverrides", "experiment_exposure"]
date: "2026-11-27"
content_type: reference
---

:::note[Preview]
Signals experiments are in preview. The browser plugin's experiments API can change between versions.
:::

The experiments functions are exported from `@snowplow/signals-browser-plugin`, and the React hook from `@snowplow/signals-browser-plugin/react`. To set them up, follow the [quickstart](/docs/signals/applications/experiments/index.md).

## Parameters

Call `loadExperiments()` on every page, then read variants with `getExperimentVariant()` or the React hook.

### Functions

| Function | Returns | Notes |
| --- | --- | --- |
| `loadExperiments(options)` | A promise that resolves once the assignments load, fail, or take longer than `timeoutMs`. Never rejects. | Assignments that arrive after `timeoutMs` still apply, and listeners run. Calling it again with the same options loads again only if the previous load failed, or the user's `domain_userid` or `user_id` changed. |
| `getExperimentVariant(name)` | The user's variant key in the experiment called `name`, or `null` when they aren't in it or the answer is still loading | `name` must match the experiment's name in Signals exactly. Tracks an `experiment_exposure` event once per page view, except for a finished experiment's variant or an override. |
| `isLoadingExperiment(name)` | `true` while the plugin has no answer for the experiment called `name` yet | Never `true` for longer than `timeoutMs`. Turns `false` as soon as the plugin knows the user can't be in the experiment. See [Handle the loading state](/docs/signals/applications/experiments/usage/index.md#handle-the-loading-state). |
| `isLoadingExperiments()` | `true` while the plugin has no answer yet, on the browser's first page with experiments, or a new visit's first page | Never `true` for longer than `timeoutMs` |
| `onExperimentsChange(listener)` | A function that removes the listener | `listener` runs with no arguments when the assignments or entry conditions load, the wait times out, the user enters an experiment while on the page, `loadExperiments()` loads again after a login or logout, or an override changes |
| `overrideExperiment(name, variant)` | Nothing | Forces `getExperimentVariant(name)` to return `variant` on this browser until the tab closes. Pass `null` to clear it. See [Check a variant before users see it](/docs/signals/applications/experiments/usage/index.md#check-a-variant-before-users-see-it). |
| `clearExperimentOverrides()` | Nothing | Clears every override, including those set from the page URL |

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
  <Param name="localEvaluation" type="boolean" required={false} default={true}>
    Whether to decide entry in the browser, from the events this tracker tracks. With `false`, the plugin loads no entry conditions, and users enter only once their event reaches Signals. See [Control when users enter](/docs/signals/applications/experiments/usage/index.md#control-when-users-enter).
  </Param>
  <Param name="allowUrlOverrides" type="boolean" required={false} default={false}>
    Whether to read overrides from the page URL, as `?sp_experiment=<name>:<variant>`. Repeat the parameter for more experiments, and leave the variant empty to clear one. Turn it on only where visitors can't follow a shared link, for example on a staging site.
  </Param>
  <Param name="initialAssignments" type="InitialExperimentAssignments" required={false}>
    The user's assignments, read by your server while it rendered the page: the body of `GET /api/v1/experiments`, with the `domain_userid` and `user_id` it was read for. Answers the page's first load, when the tracker's identifiers match. See [Show variants on server-rendered pages](/docs/signals/applications/experiments/server-rendering/index.md).
  </Param>
  <Param name="initialConfig" type="object" required={false}>
    The running experiments' entry conditions, read by your server: the body of `GET /api/v1/experiments/browser_config`, as it is. Ignored with `localEvaluation: false`.
  </Param>
</ParamTable>

The plugin also exports the TypeScript types `ExperimentsConfiguration`, `InitialExperimentAssignments`, `ExperimentAssignment`, and `ExperimentAttributeValue`.

### React hook

`useExperimentVariant(name)` returns the experiment's state for the current user, and re-renders the component when it changes. It needs React 18 or later.

| Property | Type | Description |
| --- | --- | --- |
| `variant` | `string \| null` | The value of `getExperimentVariant(name)` |
| `loading` | `boolean` | The value of `isLoadingExperiment(name)` |

On the server, the hook returns `{ variant: null, loading: true }`. It only works with the plugin installed from npm, not with a plugin loaded from the CDN with `sp.js`.

### Tracked event

`getExperimentVariant()` and `useExperimentVariant()` track an `experiment_exposure` [self-describing event](/docs/fundamentals/events/index.md#self-describing-events) the first time they return a variant on each page view, except for a finished experiment's served variant and for overrides. They track it with the tracker that loaded the experiments. When the plugin decided entry in the browser, this event is what enters the user in Signals.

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

## Errors

The plugin never throws from these functions. It logs these messages to the browser console:

| Message | Level | Cause |
| --- | --- | --- |
| `loadExperiments: no tracker has activated SignalsPlugin` | Error | No tracker has `SignalsPlugin()`, or `loadExperiments()` ran before the tracker was created |
| `No domain_userid (anonymous tracking?); no experiments to load` | Warning | The tracker has no `domain_userid`, for example with anonymous tracking |
| `Local evaluation needs browser tracker 4.9.0 or later; Signals decides entry` | Warning | The browser tracker is older than 4.9.0, so the plugin can't decide entry in the browser |
| `Failed to load experiments` | Warning | The assignments request failed |
| `Failed to load the experiments config` | Warning | The entry conditions request failed. Signals decides entry until it loads. |
| `initialAssignments were read for other identifiers; loading them` | Warning | The tracker's `domain_userid` or `user_id` doesn't match `initialAssignments` |
| `initialConfig is not an experiments config; loading it` | Warning | `initialConfig` isn't the `browser_config` response body |
| `Experiment overrides active; no exposures are tracked for` | Warning | Overrides are set, and the message lists them |
| `Experiments change listener failed` | Error | A listener passed to `onExperimentsChange()` threw |

## Version applicability

{/* TODO: add <AppliesTo> once the plugin release with experiments is published and the component is in src/componentVersions.js. Confirm the version: 0.4.0-rc.1 has experiments without localEvaluation, initialAssignments, initialConfig, or isLoadingExperiment(). */}

Experiments need version 0.4.0 or later of the Signals browser plugin, and version 4.9.0 or later of the browser tracker.

```mdx-code-block
import SignalsFreeTier from "@site/docs/reusable/signals-free-tier/_index.md"

<SignalsFreeTier/>
```
