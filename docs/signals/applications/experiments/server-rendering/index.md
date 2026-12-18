---
title: "Show Signals experiment variants on server-rendered pages"
sidebar_position: 22
sidebar_label: "Server-rendered pages"
description: "Read a user's Signals experiment assignments on your server while it renders the page, and pass them to the browser plugin, so a first visit shows the variant without waiting."
keywords: ["signals experiments", "server-side rendering", "ssr", "initialAssignments", "initialConfig", "domain_userid", "_sp_id cookie"]
date: "2026-12-18"
content_type: how-to
---

:::note[Preview]
Signals experiments are in preview. The browser plugin's experiments API can change between versions.
:::

On a user's first visit, the browser plugin has nothing stored, so it loads the user's assignments and the experiments' entry conditions before it can show a variant. Until then, your app shows a placeholder or its default. If your server renders the page, it can read both from the Signals API while it renders, and pass them to `loadExperiments()`. The plugin then decides on the first render, without waiting for a request.

The server needs the user's `domain_userid` to read their assignments. On a first visit the browser has none yet, so your server creates one and sets it in the tracker's ID cookie, and the tracker uses it instead of creating its own.

## Before you begin

You'll need:

* Experiments on your website, set up as in the [quickstart](/docs/signals/applications/experiments/index.md)
* A tracker that stores its ID in a cookie, with `stateStorageStrategy` set to `cookie` or `cookieAndLocalStorage`, the default. Your server can't read `localStorage`.
* The tracker's `cookieDomain` option set, so your server knows which domain the tracker's cookies use. Without it, the tracker uses the highest domain it can set a cookie on, such as `example.com` for `shop.example.com`.

## Pass the assignments from your server

The examples use Node.js with Express and its `cookie-parser` middleware, and a tracker created with `cookieDomain: '.example.com'`.

<Steps>

### Read or create the domain user ID

{/* TODO: once the browser tracker's domainUserId option is released (snowplow/documentation#2123), point to it here instead of writing the _sp_id cookie. */}

For each page request, read the `domain_userid` from the tracker's `_sp_id` cookie. It's the first dot-separated field of the cookie value. If there's no cookie, create a UUID, and set the cookie in the response:

* Name: `_sp_id.`, followed by the first four hex characters of the SHA-1 hash of the cookie domain and path, such as `sha1('.example.com/')`. Hash the domain exactly as you set it in `cookieDomain`, leading dot included. If you set the tracker's `cookieName` option, use that prefix instead of `_sp_`, and if you changed the cookie path, use that path.
* Value: `<domain_userid>.<now>.0.<now>.`, with `<now>` in seconds since the epoch
* Domain: the tracker's cookie domain. Don't make it `HttpOnly`, because the tracker has to read it.

This cookie format is internal to the tracker, not a public API. It's how version 4.10 of the browser tracker reads the cookie. See [the `_sp_id` cookie](/docs/sources/web-trackers/cookies-and-local-storage/index.md#domain-id-cookie-_sp_id) for the full format.

```javascript
import { createHash, randomUUID } from 'node:crypto';

const COOKIE_DOMAIN = '.example.com'; // The tracker's cookieDomain, exactly as set
const COOKIE_PATH = '/';
const ID_COOKIE =
  '_sp_id.' + createHash('sha1').update(COOKIE_DOMAIN + COOKIE_PATH).digest('hex').slice(0, 4);
const TWO_YEARS_MS = 2 * 365 * 24 * 60 * 60 * 1000;

function domainUserIdFor(req, res) {
  const stored = req.cookies[ID_COOKIE]?.split('.')[0];
  if (stored) return stored;

  const id = randomUUID();
  const now = Math.floor(Date.now() / 1000);
  res.cookie(ID_COOKIE, `${id}.${now}.0.${now}.`, {
    domain: COOKIE_DOMAIN,
    path: COOKIE_PATH,
    maxAge: TWO_YEARS_MS,
  });
  return id;
}
```

Only set the cookie when the tracker would. With [anonymous tracking](/docs/sources/web-trackers/anonymous-tracking/index.md) until the user consents, the tracker sets no cookie, so your server shouldn't either.

### Read the assignments and entry conditions

Request the user's assignments from `GET /api/v1/experiments`, and the running experiments' entry conditions from `GET /api/v1/experiments/browser_config`, on your Signals API URL. Neither needs an API token. Pass `user_id` too when the user is logged in.

Reading the assignments enters the user into the experiments whose entry conditions already hold, as a load from the browser does. Only read them for visitors you track: not for bots, and not before the user consents.

```javascript
const SIGNALS_API = 'https://000000000000.signals.snowplowanalytics.com';

async function readExperiments({ domainUserId, userId }) {
  const params = new URLSearchParams({ domain_userid: domainUserId });
  if (userId) params.set('user_id', userId);

  const [assignments, config] = await Promise.all([
    fetch(`${SIGNALS_API}/api/v1/experiments?${params}`).then((r) => r.json()),
    fetch(`${SIGNALS_API}/api/v1/experiments/browser_config`).then((r) => r.json()),
  ]);

  return {
    initialAssignments: { domain_userid: domainUserId, user_id: userId ?? null, ...assignments },
    initialConfig: config,
  };
}
```

If a request fails, leave that option out. The plugin then loads it in the browser, as it does without a server.

### Pass them to the plugin

Embed the result in the page, and pass both options to `loadExperiments()` in the browser:

```javascript
loadExperiments({
  endpoint: '000000000000.signals.snowplowanalytics.com',
  initialAssignments: window.__EXPERIMENTS__.initialAssignments,
  initialConfig: window.__EXPERIMENTS__.initialConfig,
});
```

`initialAssignments` answers the page's first load, and only when the tracker's `domain_userid` and `user_id` are the ones your server read them for. Later loads, for example after a login, go to the network as usual. The plugin uses `initialConfig` instead of loading the entry conditions, unless you pass `localEvaluation: false`.

With React, `useExperimentVariant()` returns `{ variant: null, loading: true }` on the server, so the page hydrates without a mismatch. The hook then shows the variant on the first render after hydration.

### Check the first visit

Open a page that shows the experiment in a private browser window. Check that:

* The page shows your variant, or your default, without a placeholder
* In your browser's developer tools, the first page doesn't request `/api/v1/experiments?domain_userid=…` or `/api/v1/experiments/browser_config`
* The events the tracker sends carry the `domain_userid` your server created, in the `duid` parameter

</Steps>

## Troubleshooting

The plugin logs these messages to the browser console:

| Message | Fix |
| --- | --- |
| `initialAssignments were read for other identifiers; loading them` | The tracker's `domain_userid` or `user_id` isn't the one your server read for. Check the cookie name and domain: if the tracker can't find your cookie, it creates its own ID. |
| `initialConfig is not an experiments config; loading it` | Pass the response body of `GET /api/v1/experiments/browser_config` as it is |

```mdx-code-block
import SignalsFreeTier from "@site/docs/reusable/signals-free-tier/_index.md"

<SignalsFreeTier/>
```
