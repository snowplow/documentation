---
title: "Retrieve attributes in your application"
sidebar_position: 10
sidebar_label: "Retrieve attributes"
description: "Retrieve calculated attribute values from Signals, from your backend with the Python SDK, Node.js SDK, or Signals API, or from a website or mobile app with a public service."
keywords: ["retrieve attributes", "services", "public services", "signals python sdk", "signals node sdk", "signals api", "browser plugin", "client-side attributes", "profiles store"]
date: "2026-06-11"
content_type: how-to
---

```mdx-code-block
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
```

Signals stores calculated attribute values in the Profiles Store. Your application reads them when it needs them, for example to personalize a page, choose a recommendation, or give an agent context about the user.

Where the read runs decides how you retrieve attributes:

| Read from | Use | Authentication | Identifiers |
| --- | --- | --- | --- |
| [Your backend](#retrieve-from-your-backend) | The Python SDK, Node.js SDK, or Signals API | API key | Any attribute key, up to 100 identifiers per request |
| [A website or mobile app](#retrieve-from-a-website-or-mobile-app) | A service with the `public` access mode, read with the browser plugin, the iOS or Android tracker, or the Signals API | None | UUID identifiers only, one per request |
| An AI agent | The [Signals MCP server](/docs/signals/applications/mcp-server/index.md), or an [agentic context](/docs/signals/applications/agentic-contexts/index.md) | API key | See each page |

The recommended way to read attributes is through a [service](/docs/signals/applications/services/index.md), which returns attributes from several attribute groups in one call, and pins the attribute group versions so your code doesn't change when the definitions do.

## Before you begin

To retrieve attributes, you need:

* A published [attribute group](/docs/signals/attributes/attribute-groups/index.md), and ideally a [service](/docs/signals/applications/services/index.md) that includes it
* An identifier for the user or session you want attributes for, using the [attribute key](/docs/signals/attributes/attribute-keys/index.md) the attribute groups are calculated on. For example, a `domain_sessionid` for session attributes, or a `user_id` for a logged-in user.
* For backend reads, your Signals [connection credentials](/docs/signals/connection/index.md#get-your-connection-credentials), and the [Python or Node.js SDK](/docs/signals/connection/index.md#install-the-sdk) installed if you're not calling the API directly
* For reads from a website or app, your Signals API URL, from the **Signals** > **Overview** page in Console

If an engineer on another team will write the read code, share the service name, the attribute key, the attribute names, and whether the service is public.

## Retrieve from your backend

Backend reads use an API key, so they work with any service or attribute group, and any attribute key. For a web application, the browser passes its `domain_userid` or `domain_sessionid` to your server, for example as a request parameter. Read them with the browser tracker's [`getDomainUserId` and `getDomainSessionId`](/docs/sources/web-trackers/cookies-and-local-storage/getting-cookie-values/index.md#domain-session-id) methods.

### Read a service

Create a Signals client, then read the service for an identifier:

<Tabs groupId="signals-retrieve" queryString>
<TabItem value="python" label="Python" default>

Use `get_service_attributes()` to read every attribute in a service for one identifier:

```python
from snowplow_signals import Signals

sp_signals = Signals(
    api_url=SIGNALS_API_URL,
    api_key=SNOWPLOW_API_KEY,
    api_key_id=SNOWPLOW_API_KEY_ID,
    org_id=SNOWPLOW_ORG_ID,
)

calculated_values = sp_signals.get_service_attributes(
    name="my_service",
    attribute_key="domain_userid",
    identifier="218e8926-3858-431d-b2ed-66da03a1cbe5",
)
```

| Argument | Description | Type | Required? |
| --- | --- | --- | --- |
| `name` | The name of the service | `string` | ✅ |
| `attribute_key` | The attribute key the service's attribute groups are calculated on | `string` | ✅ |
| `identifier` | The attribute key value to read attributes for | `string` | ✅ |

The method returns a `dict` with one entry per attribute, and `None` where there's no value. The Python SDK reads one identifier per call. To read several identifiers in one request, use the Node.js SDK or the Signals API.

</TabItem>
<TabItem value="nodejs" label="Node.js">

Use `getServiceAttributes()` to read every attribute in a service for one identifier, or `getBatchServiceAttributes()` for several identifiers in one call:

```typescript
import { Signals } from '@snowplow/signals-node';

const signals = new Signals({
  baseUrl: SIGNALS_API_URL,
  apiKey: SNOWPLOW_API_KEY,
  apiKeyId: SNOWPLOW_API_KEY_ID,
  organizationId: SNOWPLOW_ORG_ID,
});

const calculatedValues = await signals.getServiceAttributes({
  name: "my_service",
  attribute_key: "domain_userid",
  identifier: "218e8926-3858-431d-b2ed-66da03a1cbe5",
});

const batchResults = await signals.getBatchServiceAttributes({
  name: "my_service",
  attribute_key: "domain_userid",
  identifiers: [
    "218e8926-3858-431d-b2ed-66da03a1cbe5",
    "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  ],
});
```

| Argument | Description | Type | Required? |
| --- | --- | --- | --- |
| `name` | The name of the service | `string` | ✅ |
| `attribute_key` | The attribute key the service's attribute groups are calculated on | `string` | ✅ |
| `identifier` | The attribute key value to read attributes for. For `getServiceAttributes()` | `string` | ✅ |
| `identifiers` | Up to 100 attribute key values to read attributes for. For `getBatchServiceAttributes()` | `string[]` | ✅ |

</TabItem>
<TabItem value="api" label="Signals API">

Send a `POST` request to `/api/v1/get-online-attributes`, with a [bearer token](/docs/signals/connection/index.md#signals-api). Name the service, and one attribute key with a list of up to 100 identifiers:

```bash
curl -X POST '{{API_URL}}/api/v1/get-online-attributes' \
  --header 'Authorization: Bearer <JWT>' \
  --header 'Content-Type: application/json' \
  --data '{
    "service": "my_service",
    "attribute_keys": {
      "domain_userid": [
        "218e8926-3858-431d-b2ed-66da03a1cbe5",
        "f47ac10b-58cc-4372-a567-0e02b2c3d479"
      ]
    }
  }'
```

The response has one array per attribute, with one value per identifier in the order you sent them, and `null` where there's no value:

```json
{
  "page_views_count": [12, null],
  "unique_pages_viewed": [5, null]
}
```

</TabItem>
</Tabs>

### Read an attribute group without a service

You can also read named attributes from a single [attribute group](/docs/signals/attributes/attribute-groups/index.md), without a service. This is useful when you want a few attributes, or haven't defined a service yet.

<Tabs groupId="signals-retrieve" queryString>
<TabItem value="python" label="Python" default>

Use `get_group_attributes()`:

```python
calculated_values = sp_signals.get_group_attributes(
    name="my_attribute_group",
    version=1,
    attributes=["page_view_count"],
    attribute_key="domain_userid",
    identifier="218e8926-3858-431d-b2ed-66da03a1cbe5",
)
```

| Argument | Description | Type | Required? |
| --- | --- | --- | --- |
| `name` | The name of the attribute group | `string` | ✅ |
| `version` | The attribute group version | `int` | ✅ |
| `attributes` | The names of the attributes to retrieve | `string` or list of `string` | ✅ |
| `attribute_key` | The attribute key the attribute group is calculated on | `string` | ✅ |
| `identifier` | The attribute key value to read attributes for | `string` | ✅ |

</TabItem>
<TabItem value="nodejs" label="Node.js">

Use `getGroupAttributes()`:

```typescript
const calculatedValues = await signals.getGroupAttributes({
  name: "my_attribute_group",
  version: 1,
  attributes: ["page_view_count"],
  attribute_key: "domain_userid",
  identifier: "218e8926-3858-431d-b2ed-66da03a1cbe5",
});
```

| Argument | Description | Type | Required? |
| --- | --- | --- | --- |
| `name` | The name of the attribute group | `string` | ✅ |
| `version` | The attribute group version | `number` | ✅ |
| `attributes` | The names of the attributes to retrieve | `string[]` | ✅ |
| `attribute_key` | The attribute key the attribute group is calculated on | `string` | ✅ |
| `identifier` | The attribute key value to read attributes for | `string` | ✅ |

</TabItem>
<TabItem value="api" label="Signals API">

Send a `POST` request to `/api/v1/get-online-attributes`, listing up to 100 attributes as `<attribute_group>_v<version>:<attribute>`:

```bash
curl -X POST '{{API_URL}}/api/v1/get-online-attributes' \
  --header 'Authorization: Bearer <JWT>' \
  --header 'Content-Type: application/json' \
  --data '{
    "attributes": ["my_attribute_group_v1:page_view_count"],
    "attribute_keys": {
      "domain_userid": ["218e8926-3858-431d-b2ed-66da03a1cbe5"]
    }
  }'
```

</TabItem>
</Tabs>

### Read by a lookup identifier

Attributes keyed on `snowplow_id` with [identity resolution](/docs/signals/attributes/identity-resolution/index.md) are read the same way as any other attributes. Set the attribute key to one of the key's lookup identifiers, such as `domain_userid` or `user_id`, and the identifier to its value:

```python
attributes = sp_signals.get_service_attributes(
    name="my_person_service",
    attribute_key="user_id",
    identifier="jane@example.com",
)
```

A read returns the attributes of the person the identifier was most recently seen with. Reading by any attribute key other than `snowplow_id` or one of its lookup identifiers returns an HTTP `400` error that lists the ones you can use.

All the attribute groups in a service use the same attribute key. Attributes keyed on `snowplow_id` are calculated from the event stream, so warehouse attribute groups keyed on `user_id` go in a separate service. To combine them, read both services with the same `user_id`: the warehouse service by its `user_id` key, and the `snowplow_id` service by its `user_id` lookup identifier.

### Handle the response

A read returns one entry per attribute. For example, a service with session attributes returns:

```json
{
  "page_views_count": 12,
  "unique_pages_viewed": 5,
  "first_event_timestamp": "2026-04-09T14:23:01.000Z",
  "last_event_timestamp": "2026-04-09T14:41:03.000Z"
}
```

When you handle the response:

* An attribute is `null` if Signals hasn't seen the identifier on an event yet, or the value has expired after the attribute group's lifetime
* Warehouse attributes are `null` until the first sync after the identifier appears in the table
* [Formula attributes](/docs/signals/attributes/attributes/formula-reference/index.md) are a number, `true` or `false`, or `null`. For an identifier Signals hasn't seen, each formula attribute is its fallback value, or `null` without one

## Retrieve from a website or mobile app

Websites and mobile apps can read a service with the `public` access mode directly, without an API token or a backend to proxy the request. Use this to personalize a page or screen with the current user's attributes, such as showing recently viewed products.

Public reads differ from backend reads in these ways:

* Each read returns every attribute in the service for one identifier
* The identifier must be a UUID, such as a `domain_userid`, `domain_sessionid`, `client_session_user_id`, or `client_session_session_id`. Public services can't be read by a `user_id` or other non-UUID identifier.
* Requests are allowed from any origin, and responses are never cached

### Make the service public

A service's access mode decides who can read it:

* **Private** (`authenticated`): reading the service requires a Snowplow API token, so only your own backend can read it. This is the default.
* **Public** (`public`): websites and apps can also read the service directly, without a token. A public service can still be read with an API token, in the same way as any other service.

:::warning[Public services expose their attributes]
Anyone who has an identifier, such as a user's `domain_userid`, can read the attributes stored for it from a public service. Every attribute group in the service is exposed. Only make a service public if all of its attributes are safe to show to the user they describe, and are keyed by an identifier the browser or device already holds. Don't include personal or sensitive data in a public service.
:::

The service must be keyed by the attribute key that your application reads it by. For web applications, that's usually `domain_userid` or `domain_sessionid`. For mobile apps, use the built-in `client_session_user_id` or `client_session_session_id` [attribute keys](/docs/signals/attributes/attribute-keys/index.md), which are based on the identifiers in the mobile trackers' session entity.

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

Choose the access mode in the **Access** section of the service form: **Private** or **Public**. Choosing **Public** opens a confirmation dialog that describes what becomes readable. Click **Make public** to confirm.

Public services show a **Public** badge in the services list and on the service details page. In the attribute groups tables, the badge also marks every attribute group that's part of a public service.

</TabItem>
<TabItem value="sdk" label="Python SDK">

Set `access_mode` to `public` when defining the service, then publish it. This needs version 0.4.13 or later of the Python SDK.

```python
from snowplow_signals import Service

my_public_service = Service(
    name='my_public_service',
    owner="user@company.com",
    attribute_groups=[
        {"name": "page_engagement", "version": 1},
    ],
    access_mode="public",
)

sp_signals.publish([my_public_service])
```

To make a public service private again, publish it with `access_mode="authenticated"`.

</TabItem>
</Tabs>

Changes to the access mode take effect within a few seconds of publishing the service.

### Read the service

Pass the attribute key that the service is keyed by, and the identifier to read it for, such as the current user's ID from the tracker. You'll also need your Signals API URL. You don't need any other [connection credentials](/docs/signals/connection/reference/index.md#connection-credentials).

<Tabs groupId="signals-client" queryString>
<TabItem value="browser" label="Browser" default>

Use `getServiceAttributes()` from the [Signals browser plugin](https://www.npmjs.com/package/@snowplow/signals-browser-plugin), version 0.3.0 or later. To read the service for the current user, pass the `domain_userid` from the Snowplow [browser tracker](/docs/sources/web-trackers/index.md):

```typescript
import { newTracker } from '@snowplow/browser-tracker';
import { getServiceAttributes, ServiceAttributesError } from '@snowplow/signals-browser-plugin';

const tracker = newTracker('sp1', '{{collector_url}}', { appId: 'my-app-id' });

try {
  const attributes = await getServiceAttributes({
    endpoint: '000000000000.signals.snowplowanalytics.com',
    service: 'my_public_service',
    attributeKey: 'domain_userid',
    identifier: tracker.getDomainUserId(),
  });
  console.log(attributes.page_views_count); // null if there's no value yet
} catch (e) {
  if (e instanceof ServiceAttributesError) {
    console.warn(e.status, e.message);
  }
}
```

To read by session, pass `domain_sessionid` with `tracker.getDomainSessionId()`, available from version 4.9.0 of the browser tracker.

The function takes these options:

| Option | Description | Type | Required? |
| --- | --- | --- | --- |
| `endpoint` | Your Signals API URL | `string` | ✅ |
| `service` | The name of a service with the `public` access mode | `string` | ✅ |
| `attributeKey` | The attribute key the identifier belongs to, for example `domain_userid`. For a service keyed by `snowplow_id`, use one of its lookup identifiers | `string` | ✅ |
| `identifier` | The UUID to read the service for | `string` | ✅ |
| `timeoutMs` | How long to wait for a response, in milliseconds. Defaults to `2000` | `number` | ❌ |

The function resolves to an object with every attribute in the service by name. The values aren't typed, because the service is defined in Signals and can change without your code changing. Check their shape before you rely on it, for example with a schema library such as Zod.

</TabItem>
<TabItem value="ios" label="iOS">

Add a `SignalsConfiguration` when [creating the tracker](/docs/sources/mobile-trackers/signals/index.md), then call `getServiceAttributes` on `tracker.signals`. To read the service for the current user, pass the `client_session_user_id` attribute key with the `userId` from the tracker's session:

```swift
guard let userId = tracker.session?.userId else { return }

tracker.signals.getServiceAttributes(
    service: "app_profile",
    attributeKey: "client_session_user_id",
    identifier: userId
) { attributes, error in
    if let error = error {
        print("Signals read failed (\(error.status)): \(error.message)")
    } else if let attributes = attributes {
        // NSNull if there's no value yet
        print(attributes["screen_views_count"] ?? "no value")
    }
}
```

The completion handler runs on the main queue. On iOS 13 and later, you can use Swift concurrency instead:

```swift
do {
    let attributes = try await tracker.signals.getServiceAttributes(
        service: "app_profile",
        attributeKey: "client_session_user_id",
        identifier: userId
    )
} catch let error as SignalsError {
    print(error.status, error.message)
}
```

To read by session, pass `client_session_session_id` with `tracker.session?.sessionId`. The session ID exists once the tracker has tracked its first event.

</TabItem>
<TabItem value="android" label="Android (Kotlin)">

Add a `SignalsConfiguration` when [creating the tracker](/docs/sources/mobile-trackers/signals/index.md), then call `getServiceAttributes` on `tracker.signals`. To read the service for the current user, pass the `client_session_user_id` attribute key with the `userId` from the tracker's session. The callback runs on a background thread.

```kotlin
val userId = tracker.session?.userId ?: return

tracker.signals.getServiceAttributes(
    "app_profile",
    "client_session_user_id",
    userId
) { result ->
    if (result.isSuccess) {
        val screenViews = result.attributes?.get("screen_views_count") // null if there's no value yet
    } else {
        Log.w("Signals", "${result.error?.status}: ${result.error?.message}")
    }
}
```

To read by session, pass `client_session_session_id` with `tracker.session?.sessionId`. The session ID exists once the tracker has tracked its first event.

</TabItem>
<TabItem value="android-java" label="Android (Java)">

Add a `SignalsConfiguration` when [creating the tracker](/docs/sources/mobile-trackers/signals/index.md), then call `getServiceAttributes` on the Signals controller. To read the service for the current user, pass the `client_session_user_id` attribute key with the `userId` from the tracker's session. The callback runs on a background thread.

```java
String userId = tracker.getSession().getUserId();

tracker.getSignals().getServiceAttributes("app_profile", "client_session_user_id", userId, result -> {
    if (result.isSuccess()) {
        Map<String, Object> attributes = result.getAttributes();
    } else {
        Log.w("Signals", result.getError().getStatus() + ": " + result.getError().getMessage());
    }
});
```

</TabItem>
<TabItem value="api" label="Signals API">

Send a `GET` request to `/api/v1/services/{service}`, with the attribute key name and identifier as a query parameter. Don't include an `Authorization` header.

```bash
curl '{{API_URL}}/api/v1/services/my_public_service?domain_userid=218e8926-3858-431d-b2ed-66da03a1cbe5'
```

The response contains every attribute in the service by name, with `null` where there's no value yet:

```json
{
  "attributes": {
    "page_views_count": 4,
    "unique_pages_viewed": ["https://example.com/", "https://example.com/pricing"]
  }
}
```

</TabItem>
</Tabs>

## Troubleshooting

Each method reports failures with a status code and the API's error message. When you call the API directly, error responses have a JSON body with an `error` field. In the messages, values in angle brackets stand for your request's values.

| Status | Error message | Fix |
| --- | --- | --- |
| `400` | `only one attribute key is allowed, got <n>` | Send one attribute key per request |
| `400` | `attribute key '<key>' has <n> identifiers, max is 100` | Split the request into batches of at most 100 identifiers |
| `400` | `attributes count <n> exceeds maximum of 100` | Split the request, or group the attributes into a service |
| `400` | `attribute key '<key>' can't be used to read '<name>': attributes keyed on snowplow_id can only be read by snowplow_id or its lookup identifiers (<identifiers>)` | Read with `snowplow_id` or one of the lookup identifiers the message lists |
| `400` | `exactly one identifier is required as a query parameter, e.g. ?domain_userid=<uuid>` | Send exactly one identifier in a public read |
| `400` | `only UUIDs allowed as attribute key values. Failed for key: <key>` | Send a UUID identifier. Read non-UUID identifiers such as `user_id` from your backend |
| `401` | `Invalid or expired JWT` | Check your [connection credentials](/docs/signals/connection/index.md). Tokens are valid for 24 hours |
| `404` | `service not found` | Check the service name and publish the service. For a public read, also set its access mode to `public` |
| `0` | None: no request was sent, or no response arrived before the timeout. Only the browser plugin and the mobile trackers return it | Check the tracker's Signals configuration, or increase `timeoutMs` |

If every attribute is `null`, check that you read with the attribute key the attribute groups are calculated on, that your events carry the identifier, for example with the [Snowplow Inspector](/docs/testing/snowplow-inspector/signals-integration/index.md), and that the attribute group is published.

To use retrieved attributes in a demo app, follow [Build a personalized travel agent](/tutorials/signals-personalize-travel/intro) or [Score prospects in real time](/tutorials/signals-ml-prospect-scoring/intro).

```mdx-code-block
import SignalsFreeTier from "@site/docs/reusable/signals-free-tier/_index.md"

<SignalsFreeTier/>
```
