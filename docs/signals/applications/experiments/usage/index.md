---
title: "Use Signals experiment variants in your app"
sidebar_position: 20
sidebar_label: "Use variants in your app"
description: "Handle the loading state, control when users enter a Signals experiment, run experiments on logged-in users, check a variant before users see it, and keep the results accurate."
keywords: ["signals experiments", "a/b testing", "onExperimentsChange", "isLoadingExperiment", "useExperimentVariant", "overrideExperiment", "setUserId", "localEvaluation", "exposure"]
date: "2026-11-27"
content_type: how-to
---

:::note[Preview]
Signals experiments are in preview. The browser plugin's experiments API can change between versions.
:::

Once your website [shows a variant](/docs/signals/applications/experiments/index.md), decide what users see while their assignments load, and what happens when they enter an experiment or log in while already on the page. The examples on this page use the `free_shipping_banner` experiment from the quickstart.

## Handle the loading state

`isLoadingExperiment(name)` is `true` while the plugin has no answer for that experiment yet, and never for longer than `timeoutMs`, 1500 ms by default. While it's `true`, `getExperimentVariant()` returns `null`, even for users in the experiment. The plugin doesn't render anything in the meantime: show a placeholder, as in the [quickstart](/docs/signals/applications/experiments/index.md#show-the-variant), or your default. In React, the hook's `loading` value is the same flag. `isLoadingExperiments()`, without a name, is the page-wide flag. It doesn't turn `false` early for an experiment the user can't be in, so prefer `isLoadingExperiment(name)`.

It's `true` in these cases:

* On the browser's first page with experiments, until the assignments and the experiments' entry conditions load
* On the first page of a new visit, for an experiment whose conditions only Signals can decide, such as country, until Signals answers for this visit
* Right after a login, for a `user_id` experiment the user could enter, until the new user's assignments load

Otherwise, the plugin uses the previous page's assignments until the new ones load, so returning users see their variant, or your default, on the first render. If an experiment was stopped or finished since then, its variant changes when the new assignments load.

The plugin keeps those assignments in `localStorage`, under the `sp_signals_experiments` key: the `domain_userid`, a hash of the `user_id` (never the ID itself), and the user's assignments. It also keeps the experiments' entry conditions under `sp_signals_experiments_config`, and this visit's attribute values under `sp_signals_experiments_session`. Include these keys with the tracker's own storage in your consent and privacy notices.

To render without a placeholder, await `loadExperiments()`. It resolves once the assignments load, fail, or take longer than `timeoutMs`, and never rejects. This delays rendering on every page by up to `timeoutMs`, including for returning users. To show the variant on a first visit without waiting, read the assignments on your server: see [Show variants on server-rendered pages](/docs/signals/applications/experiments/server-rendering/index.md).

## Control when users enter

By default, the plugin decides entry in the browser. On each page, it loads the running experiments' entry conditions, and after each event it tracks, it checks them. When they hold, `getExperimentVariant()` returns the variant that Signals would give, and the exposure it tracks enters the user in Signals too. The user sees their variant on the same page as the event that lets them in.

The plugin decides these conditions in the browser:

* **This visit**: the page, referrer URL, campaign, and browser language, from the page's URL as it loads, and after each route change in a single-page app
* **Behaviour in this visit**: events the tracker tracked since the visit started
* **About the user** and **Last N days**: the value Signals holds, which comes with each page's assignments, plus this page's events
* **Your attributes**: stream attributes the browser can calculate from the tracker's events

Signals decides the rest once the event reaches it, usually a second or more later. That includes fields the pipeline adds, such as country, region, and traffic source type, and attributes calculated from data the browser doesn't have.

To keep the browser's decisions in step with Signals:

* Call `loadExperiments()` on every page that tracks events, so the plugin sees every event of the visit
* Track a page view for each route in a single-page app. The browser can enter a user from the page view it expects. If your app never tracks it, Signals never sees the condition.
* Keep negative amounts, such as refunds, out of a property that a "Total of a property" condition adds up

To leave every entry to Signals, pass `localEvaluation: false`. The plugin then loads no entry conditions, and users enter only once their event reaches Signals. Pass it on every page or none: on a page without browser entry, the plugin misses that page's events, and Signals decides the rest of the visit.

### Show the variant to users who enter mid-page

When Signals enters a user while they're on the page, the plugin hears about it over a connection to the Signals API, which it keeps open while a listener is registered. To show the variant without a reload, register a listener with `onExperimentsChange()`, and read the variant again inside it, as in the [quickstart](/docs/signals/applications/experiments/index.md#show-the-variant). Without a listener, the user sees their variant only after a full page load. In a single-page app, route changes don't load the assignments again, so register the listener once and keep it while the app shows the experiment.

The listener runs when the assignments or entry conditions load, when the wait times out, when the user enters an experiment, after `loadExperiments()` loads again for a login or logout, and when an override changes. `onExperimentsChange()` returns a function that removes the listener. Call it when the part of the page that shows the experiment goes away:

```javascript
const unsubscribe = onExperimentsChange(renderHeader);

// Later, when the header is removed
unsubscribe();
```

`useExperimentVariant()` does this for you, so React components re-render on their own.

## Run experiments on logged-in users

An experiment with the `user_id` attribute key follows a person across devices, but only enters and counts logged-in users. Someone who never logs in never enters it, and `getExperimentVariant()` returns `null` for it while they're logged out.

Call [`setUserId()`](/docs/sources/web-trackers/tracking-events/index.md#setuserid) before the events that would enter the user, so that they carry the `user_id`. On a page where the user is already logged in, call it before `loadExperiments()`.

The plugin doesn't notice a login or logout by itself. After the user logs in or out, call `loadExperiments()` again with the same settings, and wait for the new user's assignments:

```javascript
import { setUserId } from '@snowplow/browser-tracker';

async function onLogin(user) {
  setUserId(user.id);
  await loadExperiments({ endpoint: '000000000000.signals.snowplowanalytics.com' });
  renderHeader();
}
```

Variants from `domain_userid` experiments persist through login and logout, and a `user_id` experiment's variant is lost at logout. A user can be in one `domain_userid` experiment and one `user_id` experiment at the same time. The plugin reuses a stored `user_id` assignment only for the same `user_id`, so it never shows one user's variant to another user of a shared browser.

Signals serves assignments without an API token, so anyone who knows a `user_id` can read that user's variants, and the current values of the attributes that the entry conditions read. The response identifies experiments by a hash of their names, never the names themselves. If your `user_id` is guessable, such as an email address or a customer number, use an opaque ID instead.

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

Then open a page with `?sp_experiment=free_shipping_banner:banner`, or click **Preview variant** on the experiment in Console to build the link. Repeat the parameter for more experiments, and use `?sp_experiment=free_shipping_banner:` to clear one. URL overrides are off by default, so a shared link can't show a variant to your visitors.

An override changes nothing in Signals: forcing a variant doesn't enter your browser or track an exposure, and server-side code still sees your real assignment. If your browser meets the entry conditions, it enters as usual, but tracks no exposures while the variant is forced. Overrides last until you close the browser tab, and the plugin logs a warning while any are set. The plugin doesn't validate variant keys: a misspelled key is returned unchanged, and your app shows its default.

## Keep results accurate

How you track events affects who enters an experiment and how their results are counted:

* Users are identified by the tracker's `domain_userid`, or by their `user_id` in a `user_id` experiment. Track your goal events with the same tracker and cookie domain as the one that loads experiments, and for a `user_id` experiment, after you call `setUserId()`.
* Users tracked [anonymously](/docs/sources/web-trackers/anonymous-tracking/index.md) have no `domain_userid`, so they never enter experiments, and `getExperimentVariant()` returns `null` for them
* In a single-page app, an exposure tracked when a route renders, before the app tracks the route's page view, carries the previous page view's ID. To give it the route's own page view ID, track the page view before the route renders.

Reading the variant is what counts as an exposure. In React, the hook tracks the exposure during rendering, so a render that React discards, for example in a transition or while suspended, still counts.

### Stop or finish an experiment

When you [stop or finish](/docs/signals/applications/experiments/create/index.md#stop-finish-or-delete-an-experiment) an experiment, your code doesn't need to change:

* For a stopped experiment, `getExperimentVariant()` returns `null`, and your app shows its default
* For a finished experiment, it returns the variant you chose, for every user, without tracking an exposure. For a `user_id` experiment, only logged-in users get it.

Both apply from the user's next page load. Once a page's assignments have loaded, stopping or finishing doesn't change what that page shows. On the next page, the previous page's variant can show until the new assignments load.

For every function and option, see the [API reference](/docs/signals/applications/experiments/reference/index.md).

```mdx-code-block
import SignalsFreeTier from "@site/docs/reusable/signals-free-tier/_index.md"

<SignalsFreeTier/>
```
