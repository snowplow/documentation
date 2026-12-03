---
title: "Use Signals experiment variants in your app"
sidebar_position: 20
sidebar_label: "Use variants in your app"
description: "Handle the loading state, show a variant to users who enter an experiment while on the page, run experiments on logged-in users, check a variant before users see it, and keep Signals experiment results accurate."
keywords: ["signals experiments", "a/b testing", "onExperimentsChange", "isLoadingExperiments", "useExperimentVariant", "overrideExperiment", "setUserId", "server-side rendering", "exposure"]
date: "2026-11-27"
content_type: how-to
---

:::note[Preview]
Signals experiments are in preview. The browser plugin's experiments API can change between versions.
:::

Once your website [shows a variant](/docs/signals/applications/experiments/index.md), decide what users see while their assignments load, and what happens when they enter an experiment or log in while already on the page. The examples on this page use the `free_shipping_banner` experiment from the quickstart.

## Avoid switching variants on load

`loadExperiments()` returns a promise that resolves once the assignments have loaded, or after `timeoutMs`, 1500 ms by default. It never rejects. Await it before your first render if you'd rather wait than show the default and then switch:

```javascript
await loadExperiments({ endpoint: '000000000000.signals.snowplowanalytics.com' });

renderHeader();
```

If you don't wait, `isLoadingExperiments()` tells you whether the plugin has an answer yet. While it's `true`, `getExperimentVariant()` returns `null` because the plugin doesn't know the variant yet, not because the user isn't in the experiment. Show a placeholder instead of the default:

```javascript
import { getExperimentVariant, isLoadingExperiments } from '@snowplow/signals-browser-plugin';

function renderHeader() {
  if (isLoadingExperiments()) {
    showHeaderPlaceholder();
  } else if (getExperimentVariant('free_shipping_banner') === 'banner') {
    showFreeShippingBanner();
  } else {
    showDefaultHeader();
  }
}
```

To replace the placeholder once the answer arrives, run `renderHeader()` again from an [`onExperimentsChange()`](#show-the-variant-to-users-who-enter-mid-page) listener. In React, the hook's `loading` value is the same flag, and the hook re-renders for you.

`isLoadingExperiments()` is only `true` on the browser's first page with experiments, and never for longer than `timeoutMs`. On later pages, the plugin answers with the previous page's result until the load returns, so returning users get their variant, or your default, on the first render. If an experiment stopped or finished since the previous page, its variant changes when the load answers.

The plugin keeps that result in `localStorage`, under the `sp_signals_experiments` key: the `domain_userid`, a hash of the `user_id` (never the ID itself), and the user's assignments. Include it with the tracker's own storage in your consent and privacy notices.

### Render React components on the server

`useExperimentVariant()` works with server rendering. On the server, it returns `{ variant: null, loading: true }`, so the server renders your loading placeholder, the page hydrates without a mismatch, and the component then renders the variant in the browser.

The hook only works with the plugin installed from npm. A plugin loaded from the CDN with `sp.js` keeps its own state, which the hook can't read.

## Show the variant to users who enter mid-page

A user can enter an experiment while they're on the page, when the entry condition becomes true. To show them their variant without a reload, register a listener with `onExperimentsChange()`, and read the variant again inside it, as in the [quickstart](/docs/signals/applications/experiments/index.md#show-the-variant). Without a listener, the user sees their variant from their next page load.

The listener runs when the assignments load, when the wait times out, when the user enters an experiment, and when they log in or out. `onExperimentsChange()` returns a function that removes the listener. Call it when the part of the page that shows the experiment goes away:

```javascript
const unsubscribe = onExperimentsChange(renderHeader);

// Later, when the header is removed
unsubscribe();
```

`useExperimentVariant()` does this for you, so React components re-render on their own.

## Run experiments on logged-in users

An experiment with the `user_id` attribute key follows a person across devices, but only enters and counts logged-in users. Someone who never logs in never enters it, and `getExperimentVariant()` returns `null` for it while they're logged out.

Call [`setUserId()`](/docs/sources/web-trackers/tracking-events/index.md#setuserid) before the events that would enter the user, so that they carry the `user_id`. On a page where the user is already logged in, call it before `loadExperiments()`.

After the user logs in or out, call `loadExperiments()` again with the same settings, and wait for the new user's assignments:

```javascript
import { setUserId } from '@snowplow/browser-tracker';

async function onLogin(user) {
  setUserId(user.id);
  await loadExperiments({ endpoint: '000000000000.signals.snowplowanalytics.com' });
  renderHeader();
}
```

If you don't, the plugin notices the new `user_id` after the tracker's next event, loads again, and runs your listeners. Either way, the user keeps their `domain_userid` experiments' variants through login and logout, and loses their `user_id` experiment's variant when they log out.

Signals serves assignments without an API token, so anyone who knows a `user_id` can read that user's variants. The response identifies experiments by a hash of their names, never the names themselves. If your `user_id` is guessable, such as an email address or a customer number, use an opaque ID instead.

## Check a variant before users see it

To see how a variant looks without being in the experiment, force it on your own browser with `overrideExperiment()`:

```javascript
import { overrideExperiment, clearExperimentOverrides } from '@snowplow/signals-browser-plugin';

overrideExperiment('free_shipping_banner', 'banner'); // getExperimentVariant() now returns 'banner'
overrideExperiment('free_shipping_banner', null); // back to the real assignment
clearExperimentOverrides(); // clears every override
```

To force a variant from a link instead, set `allowUrlOverrides` where you load experiments, for example only on your staging site:

```javascript
loadExperiments({
  endpoint: '000000000000.signals.snowplowanalytics.com',
  allowUrlOverrides: true,
});
```

Then open a page with `?sp_experiment=free_shipping_banner:banner`. Repeat the parameter for more experiments, and use `?sp_experiment=free_shipping_banner:` to clear one. URL overrides are off by default, so a shared link can't show a variant to your visitors.

An override changes nothing in Signals: your browser isn't entered, no exposure is tracked, and server-side code still sees your real assignment. Overrides last until you close the browser tab, and the plugin logs a warning while any are set. The plugin doesn't know an experiment's variants, so check the spelling: a misspelled variant comes back as is, and your app shows its default.

## Keep results accurate

How you track events affects who enters an experiment and how their results are counted:

* Users are identified by the tracker's `domain_userid`, or by their `user_id` in a `user_id` experiment. Track your goal events with the same tracker and cookie domain as the one that loads experiments, and for a `user_id` experiment, after you call `setUserId()`.
* Users tracked [anonymously](/docs/sources/web-trackers/anonymous-tracking/index.md) have no `domain_userid`, so they never enter experiments, and `getExperimentVariant()` returns `null` for them
* A user is in at most one running experiment per attribute key. While they're in one `domain_userid` experiment, other `domain_userid` experiments return `null` for them, but they can also be in a `user_id` experiment.

Reading the variant is what counts as an exposure. In React, the hook tracks the exposure while rendering, so if React discards a render, for example in a transition or while suspended, the exposure is still tracked.

### Stop or finish an experiment

When you stop an experiment, `getExperimentVariant()` returns `null` for it, and your app shows its default.

When you finish an experiment with a variant to keep, Signals serves that variant to everyone, whether they entered the experiment or not, until you delete the experiment. `getExperimentVariant()` returns it without tracking an exposure, so you can leave the experiment code in place until you ship the variant for good. A finished `user_id` experiment serves its variant to logged-in users only.

Both apply from the user's next page load. A page that has already loaded its assignments keeps showing the same variant.

For every function and option, see the [API reference](/docs/signals/applications/experiments/reference/index.md).

```mdx-code-block
import SignalsFreeTier from "@site/docs/reusable/signals-free-tier/_index.md"

<SignalsFreeTier/>
```
