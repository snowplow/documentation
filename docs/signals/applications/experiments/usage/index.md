---
title: "Use Signals experiment variants in your app"
sidebar_position: 20
sidebar_label: "Use variants in your app"
description: "Avoid flicker while Signals experiment variants load, control when users enter, and use experiments in single-page apps, with logged-in users, and in QA."
keywords: ["signals experiments", "a/b testing", "flicker", "single-page app", "isLoadingExperiment", "onExperimentsChange", "setUserId", "overrideExperiment", "localEvaluation"]
date: "2026-11-27"
content_type: how-to
---

:::note[Preview]
Signals experiments are in preview. The browser plugin's experiments API can change between versions.
:::

Examples use the `free_shipping_banner` experiment from the [quickstart](/docs/signals/applications/experiments/index.md).

## Avoid flicker

Only a browser's first page waits for assignments. Later pages reuse the previous answer, so returning users see their variant immediately.

While the plugin waits, `isLoadingExperiment(name)` is `true` and `getExperimentVariant(name)` returns `null`. Choose what your app shows:

| Option | How | Trade-off |
| --- | --- | --- |
| Placeholder | Render a placeholder while `isLoadingExperiment()` is `true`, as in the quickstart | Shows for up to `timeoutMs` (1500 ms) on a first visit |
| Wait | `await loadExperiments(...)` before rendering | Delays every page by up to `timeoutMs`, including for returning users |
| Server-rendered | Pass the assignments your server read | No wait. See [Server-rendered pages](/docs/signals/applications/experiments/server-rendering/index.md) |

`isLoadingExperiment()` is also `true` on a new visit's first page when a condition is decided by Signals, such as country, and right after a login in `user_id` experiments.

The plugin stores data in `localStorage` under `sp_signals_experiments`, `sp_signals_experiments_config`, and `sp_signals_experiments_session`. List these keys in your consent and privacy notices.

## When users enter

The plugin decides most conditions in the browser, so the variant shows on the page where the user qualifies. Signals decides the rest, a second or more later.

| Condition | Decided by | Variant shows |
| --- | --- | --- |
| Page, referrer URL, campaign, browser language | Browser | On page load |
| Behaviour in this visit | Browser | After the event |
| Logged in, user properties, last N days | Browser, with values from Signals | On page load |
| Your own stream attributes | Browser, when it can calculate them | After the event |
| Country, region, traffic source type, batch attributes | Signals | After the visit's first event reaches Signals |

To show the variant to users who enter mid-page, register a listener:

```javascript
const unsubscribe = onExperimentsChange(renderHeader);

// When the header is removed
unsubscribe();
```

The React hook does this automatically.

To leave every entry to Signals, pass `localEvaluation: false` to `loadExperiments()` on every page.

## Single-page apps

* Call `loadExperiments()` once, at startup. Route changes don't need another call.
* The plugin detects route changes and checks page and campaign conditions against the new URL.
* Track a page view for each route. Signals only sees page views you track.
* Keep the `onExperimentsChange()` listener registered while the app shows the experiment.
* Track the route's page view before it renders, so its exposure carries that page view's ID.

## Logged-in users

A `user_id` experiment follows a person across devices, and only includes logged-in users.

* Call [`setUserId()`](/docs/sources/web-trackers/tracking-events/index.md#setuserid) before `loadExperiments()` and before any event that should enter the user.
* After a login or logout, call `loadExperiments()` again:

```javascript
import { setUserId } from '@snowplow/browser-tracker';

async function onLogin(user) {
  setUserId(user.id);
  await loadExperiments({ endpoint: '000000000000.signals.snowplowanalytics.com' });
  renderHeader();
}
```

A user can be in one `domain_userid` and one `user_id` experiment at once. `domain_userid` variants survive login and logout. `user_id` variants clear at logout.

Assignments are served without a token, so anyone who knows a `user_id` can read that user's variants. If your `user_id` is guessable, such as an email address, use an opaque ID.

## Test a variant

Force a variant in your own browser tab. Forced variants don't enter you or track exposures.

```javascript
import { overrideExperiment, clearExperimentOverrides } from '@snowplow/signals-browser-plugin';

overrideExperiment('free_shipping_banner', 'banner'); // force a variant
overrideExperiment('free_shipping_banner', null); // back to the real assignment
clearExperimentOverrides(); // clear every override
```

To force variants from a link, turn on URL overrides, ideally only on staging:

```javascript
loadExperiments({
  endpoint: '000000000000.signals.snowplowanalytics.com',
  allowUrlOverrides: true,
});
```

Then open `?sp_experiment=free_shipping_banner:banner`, or click **Preview variant** on the experiment in Console. Leave the variant empty to clear it: `?sp_experiment=free_shipping_banner:`.

Variant keys aren't validated: a misspelled key shows your default.

For every function and option, see the [API reference](/docs/signals/applications/experiments/reference/index.md).

```mdx-code-block
import SignalsFreeTier from "@site/docs/reusable/signals-free-tier/_index.md"

<SignalsFreeTier/>
```
