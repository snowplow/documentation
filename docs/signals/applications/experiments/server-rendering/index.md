---
title: "Show Signals experiment variants on server-rendered pages"
sidebar_position: 22
sidebar_label: "Server-rendered pages"
description: "Read a user's Signals experiment assignments on your server while it renders the page, and pass them to the browser plugin, so a first visit shows the variant without waiting."
keywords: ["signals experiments", "server-side rendering", "ssr", "bootstrapping", "initialAssignments", "initialConfig", "domain_userid", "_sp_id cookie"]
date: "2026-12-18"
content_type: how-to
---

:::note[Preview]
Signals experiments are in preview. The browser plugin's experiments API can change between versions.
:::

On a first visit, the plugin loads assignments before it can show a variant. A server-rendered page can read them on the server and pass them to `loadExperiments()`, so the first page needs no placeholder.

## Before you begin

You'll need:

* Experiments set up as in the [quickstart](/docs/signals/applications/experiments/index.md)
* `stateStorageStrategy` set to `cookie` or `cookieAndLocalStorage` (the default), so your server can read the ID cookie
* `cookieDomain` set on the tracker

## Pass the assignments from your server

The examples use Node.js with Express and `cookie-parser`, and a tracker created with `cookieDomain: '.example.com'`.

<Steps>

### Get the domain user ID

{/* TODO: once the browser tracker's domainUserId option is released (snowplow/documentation#2123), point to it here instead of writing the _sp_id cookie. */}

Read the `domain_userid` from the `_sp_id` cookie. On a first visit, create a UUID and set the cookie. The tracker then uses your ID.

```javascript
import { createHash, randomUUID } from 'node:crypto';

const COOKIE_DOMAIN = '.example.com'; // The tracker's cookieDomain, exactly as set
const COOKIE_PATH = '/';
const ID_COOKIE =
  '_sp_id.' + createHash('sha1').update(COOKIE_DOMAIN + COOKIE_PATH).digest('hex').slice(0, 4);

function domainUserIdFor(req, res) {
  const stored = req.cookies[ID_COOKIE]?.split('.')[0];
  if (stored) return stored;

  const id = randomUUID();
  const now = Math.floor(Date.now() / 1000);
  res.cookie(ID_COOKIE, `${id}.${now}.0.${now}.`, {
    domain: COOKIE_DOMAIN,
    path: COOKIE_PATH,
    maxAge: 2 * 365 * 24 * 60 * 60 * 1000,
  });
  return id;
}
```

* If you set the tracker's `cookieName`, use it instead of `_sp_`. If you changed the cookie path, hash that path.
* Don't make the cookie `HttpOnly`: the tracker has to read it.
* Don't set the cookie while the tracker uses [anonymous tracking](/docs/sources/web-trackers/anonymous-tracking/index.md), for example before consent.

The cookie format is internal to the tracker and matches browser tracker 4.10. See [the `_sp_id` cookie](/docs/sources/web-trackers/cookies-and-local-storage/index.md#domain-id-cookie-_sp_id).

### Read the assignments on the server

Request the assignments and entry conditions from your Signals API URL. No token needed. Add `user_id` for logged-in users.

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

Reading assignments enters the user into experiments whose conditions already hold. Only read them for visitors you track: not bots, and not before consent. If a request fails, omit that option and the plugin loads it in the browser.

### Pass them to the plugin

Embed the result in the page and pass it to `loadExperiments()`:

```javascript
loadExperiments({
  endpoint: '000000000000.signals.snowplowanalytics.com',
  initialAssignments: window.__EXPERIMENTS__.initialAssignments,
  initialConfig: window.__EXPERIMENTS__.initialConfig,
});
```

The plugin uses them for the first page only, and only if the tracker's `domain_userid` and `user_id` match. In React, the hook returns `loading: true` on the server and shows the variant after hydration.

### Check the first visit

Open the page in a private window and check that:

* The variant, or your default, shows without a placeholder
* The page doesn't request `/api/v1/experiments?domain_userid=…` or `/api/v1/experiments/browser_config`
* The tracker's events carry your server's ID as `duid`

</Steps>

## Troubleshooting

| Console message | Fix |
| --- | --- |
| `initialAssignments were read for other identifiers; loading them` | The tracker's `domain_userid` or `user_id` doesn't match what your server read for. Check the cookie name and domain. |
| `initialConfig is not an experiments config; loading it` | Pass the `browser_config` response body as it is |

```mdx-code-block
import SignalsFreeTier from "@site/docs/reusable/signals-free-tier/_index.md"

<SignalsFreeTier/>
```
