---
title: "Use a domain user ID from your server"
sidebar_label: "Domain user ID from your server"
description: "Create the domain user ID on your server during server-side rendering, and pass it to the JavaScript tracker so that the server and the browser share one domain_userid."
keywords: ["domain userid", "domainUserId", "server-side rendering", "_sp_id cookie", "experiments"]
date: "2026-12-08"
sidebar_position: 400
content_type: how-to
---

```mdx-code-block
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
```

:::note[Tracker version]
This feature is available since version 4.11.0 of the tracker.
:::

By default, the JavaScript tracker generates a random domain user ID on the user's first visit, and stores it in the [`_sp_id` cookie](/docs/sources/web-trackers/cookies-and-local-storage/index.md#domain-id-cookie-_sp_id). With server-side rendering, your server may need the ID before the page reaches the browser, for example to get the user's experiment variant and render it. On a first visit there's no `_sp_id` cookie yet, so the server creates the ID itself and passes it to the tracker with the `domainUserId` configuration option. The server and the browser then use the same `domain_userid`.

The tracker uses the supplied ID only when no domain user ID is stored yet. It never overwrites an existing ID, so returning users keep theirs.

## Before you begin

You'll need:

* The JavaScript tracker, version 4.11.0 or later, rendered into pages by your server
* `stateStorageStrategy` set to `cookie` or `cookieAndLocalStorage` (the default). Your server can't read local storage, so with `localStorage` it would create a new ID on every request while the tracker keeps the one it stored. See [storage strategy](/docs/sources/web-trackers/cookies-and-local-storage/configuring-cookies/index.md#storage-strategy).

## Steps

Your server reads the domain user ID from the `_sp_id` cookie, or creates one, for every page request. The tracker then picks up the same ID in the browser.

<Steps>

### Read or create the ID on the server

For each page request:

1. Get the name of the ID cookie. It's `_sp_id.{{DOMAIN HASH}}` by default. The `_sp_` prefix changes if you set `cookieName`, and the domain hash depends on your cookie domain and path. Call [`getCookieName('id')`](/docs/sources/web-trackers/cookies-and-local-storage/getting-cookie-values/index.md#cookie-name) in the browser to get the full name.
2. Read the domain user ID: the first dot-separated field of the cookie value.
3. If the cookie or that field is missing, create a UUID v4.
4. Use the ID, for example to get the user's experiment variant, and embed it in the page.

```javascript
// Node.js example
import { randomUUID } from 'node:crypto';

const ID_COOKIE = '_sp_id.4209'; // The value of getCookieName('id')

function getDomainUserId(cookies) {
  return cookies[ID_COOKIE]?.split('.')[0] || randomUUID();
}
```

### Pass the ID to the tracker

Set the `domainUserId` option to the ID your server embedded in the page when you initialize the tracker. The value must be a UUID.

<Tabs groupId="platform" queryString>
  <TabItem value="js" label="JavaScript (tag)" default>

```javascript
snowplow('newTracker', 'sp', '{{collector_url_here}}', {
  appId: 'my-app-id',
  domainUserId: '9d5c3d6a-8b1e-4f7a-a3c2-5e0f1b2d4c6e', // Embedded by your server
});
```

  </TabItem>
  <TabItem value="browser" label="Browser (npm)">

```javascript
import { newTracker } from '@snowplow/browser-tracker';

newTracker('sp', '{{collector_url_here}}', {
  appId: 'my-app-id',
  domainUserId: '9d5c3d6a-8b1e-4f7a-a3c2-5e0f1b2d4c6e', // Embedded by your server
});
```

  </TabItem>
</Tabs>

The tracker stores the ID wherever it would store a generated one, according to `stateStorageStrategy`. The JavaScript tracker has no method to change the domain user ID after initialization.

### Verify the domain user ID

Open the page in a private browser window, so that no `_sp_id` cookie exists. Check that the `domain_userid` of the events the tracker sends matches the ID your server created. You can see it with [Snowplow Inspector or Snowplow Micro](/docs/sources/web-trackers/testing-debugging/index.md), or as the `duid` parameter of the Collector requests in your browser's developer tools.

Reload the page. The server now reads the same ID from the `_sp_id` cookie, and the events keep the same `domain_userid`.

</Steps>

## Troubleshooting

If events don't carry the ID your server created, check these cases:

* **The console shows `Snowplow: domainUserId must be a UUID, ignoring it`:** the value isn't a UUID. The tracker ignores it and generates a random ID. Pass a UUID, such as one from `randomUUID()`.
* **Events carry a different ID:** a domain user ID was already stored in the `_sp_id` cookie or in local storage. The stored ID always wins. Make sure your server reads the cookie before it creates an ID. A stored cookie with an empty ID field counts as no ID, so the server should create one in that case too.
* **Events carry no `domain_userid`:** [anonymous tracking](/docs/sources/web-trackers/anonymous-tracking/index.md) is enabled, or `stateStorageStrategy` is `none`. With anonymous tracking, the tracker doesn't send or store the supplied ID. It uses the ID once you call `disableAnonymousTracking()`, unless an ID was stored in the meantime. With `none`, the tracker sends no `domain_userid` at all, so the option has no effect.
* **The ID changes after `clearUserData()`:** [`clearUserData()`](/docs/sources/web-trackers/anonymous-tracking/index.md#clear-user-data) discards the supplied ID, unless you pass `preserveUser: true`. The tracker then generates a random ID.
