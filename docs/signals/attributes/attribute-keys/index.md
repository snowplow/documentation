---
title: "Choose an attribute key"
sidebar_position: 10
sidebar_label: "Choose an attribute key"
description: "Create custom attribute keys based on any event property to specify the analytical context for attribute calculations. Use built-in keys like domain_userid or define your own."
keywords: ["attribute keys", "custom attribute keys", "analytical context", "atomic properties", "event properties", "entity properties"]
date: "2026-12-04"
content_type: how-to
---

```mdx-code-block
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
```

An [attribute key](/docs/signals/concepts/index.md#attribute-keys) is the identifier that attributes are calculated against. All attribute groups need an attribute key.

Choose the built-in key that matches what you want attributes for:

| You want attributes for | Web key | Mobile key |
| --- | --- | --- |
| A session | `domain_sessionid` | `client_session_session_id` |
| A browser or device user | `domain_userid` | `client_session_user_id` |
| A logged-in user | `user_id` | `user_id` |
| A person across devices and identifiers | `snowplow_id` | `snowplow_id` |

The keys have these limits:

* `snowplow_id` needs [Identities](/docs/identities/index.md) on your pipeline, and works with stream attribute groups only. Warehouse attribute groups and backfill can't use it. See [Calculate attributes per person with identity resolution](/docs/signals/attributes/identity-resolution/index.md).
* Public services only accept UUID identifiers. A website or mobile app that reads without an API key can read by `domain_sessionid`, `domain_userid`, `client_session_session_id`, or `client_session_user_id`, but not by an identifier in another format. See [Choose a key your application can read by](#choose-a-key-your-application-can-read-by).

If none of the built-in keys fit, define a [custom attribute key](#custom-attribute-keys).

Signals includes seven built-in attribute keys:
* `domain_userid`, `domain_sessionid`, `network_userid`, and `user_id`: based on commonly used identifiers from the atomic [user-related fields](/docs/fundamentals/canonical-event/index.md#user-fields) in all Snowplow events
* `client_session_user_id` and `client_session_session_id`: based on the `userId` and `sessionId` in the [session entity](/docs/sources/mobile-trackers/tracking-events/session-tracking/index.md) that the mobile trackers add to events. These are the mobile equivalents of `domain_userid` and `domain_sessionid`, and the keys the [iOS and Android trackers](/docs/sources/mobile-trackers/signals/index.md) use to receive interventions.
* `snowplow_id`: calculates attributes per person, using the [Snowplow ID](/docs/identities/concepts/index.md#snowplow-ids) from [Identities](/docs/identities/index.md) when Identities is enabled on your pipeline. See [Calculate attributes per person with identity resolution](/docs/signals/attributes/identity-resolution/index.md).

The `client_session_user_id` and `client_session_session_id` keys are based on an entity rather than an atomic field, so you can use them with stream attribute groups, but not with batch attribute groups.

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

The built-in attribute keys are available to select when creating an attribute group in Snowplow Console: `domain_userid`, `domain_sessionid`, `network_userid`, `user_id`, `client_session_user_id`, `client_session_session_id`, and `snowplow_id`. The `snowplow_id` key shows **Requires Identities** until you [configure Identities](/docs/identities/configuration/index.md) on your pipeline.

</TabItem>
<TabItem value="sdk" label="Python SDK">

Import the built-in attribute keys directly:

```python
from snowplow_signals import (
    domain_userid,
    domain_sessionid,
    user_id,
    network_userid,
    snowplow_id,
)
```

</TabItem>
</Tabs>

## Choose a key your application can read by

Your application reads attributes by the same attribute key the attribute group is calculated on, so choose a key whose value your application has at read time. Where the read runs affects which keys work:

* Backend reads use an API key and work with any attribute key: for example, `domain_sessionid` passed from the browser for session attributes, or `user_id` from an authenticated session for a logged-in user. See [Retrieve attributes](/docs/signals/applications/retrieve-attributes/index.md#handle-the-response).
* Websites and mobile apps can read a [public service](/docs/signals/applications/retrieve-attributes/index.md#retrieve-from-a-website-or-mobile-app) without an API key. Public reads only accept UUID identifiers, such as `domain_userid`, `domain_sessionid`, `client_session_user_id`, or `client_session_session_id`.

## Custom attribute keys

You can define custom attribute keys to calculate attributes against identifiers other than the built-in ones. How you specify the key depends on the attribute group [data source](/docs/signals/concepts/index.md#choose-a-data-source).

For stream attribute groups, the key can be any property in your events:
* [Atomic](/docs/fundamentals/canonical-event/index.md#common-fields) properties: fields of the core Snowplow event, available for all events
* Event schema properties: properties within a [self-describing event](/docs/fundamentals/events/index.md#self-describing-events)
* Entity properties: properties from schemas tracked as [entities](/docs/fundamentals/entities/index.md)

For [warehouse attribute groups](/docs/signals/attributes/warehouse-config/index.md), the attributes are pre-calculated in your warehouse table, so the key isn't based on event properties. Instead, define the attribute key using the name of the table column that contains the key values.

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

Navigate to **Signals** > **Attribute keys** in Console. Click the **Create attribute key** button.

![Create attribute key form with name, description, and property selection](../../images/attribute-key-create.png)

You will need to provide:
* A unique name
* An optional description
* An optional email address for the primary owner or maintainer
* Which property you want to calculate attributes against: an atomic field, or a property from an event or entity schema
  * For keys used with warehouse attribute groups, provide the name of the table column that contains the key values instead

To edit or delete a custom attribute key, go to the key details page and click the **Edit** button, or the `⋮` button followed by **Delete**.

</TabItem>
<TabItem value="sdk" label="Python SDK">

Use the `AttributeKey` class to define a custom attribute key. For stream attribute groups, specify the property with the same [property classes](/docs/signals/attributes/attributes/index.md#select-a-property) used for defining attributes: `AtomicProperty`, `EventProperty`, or `EntityProperty`.

```python
from snowplow_signals import AttributeKey, AtomicProperty

app_id_attribute_key = AttributeKey(
    name="app_id_attribute_key",
    description="The id for the app",
    property=AtomicProperty(name="app_id"),
)
```

This table lists all available arguments:

| Argument | Description | Type | Required? |
| --- | --- | --- | --- |
| `property` | The property to calculate attributes against, for stream attribute groups | `AtomicProperty`, `EventProperty`, or `EntityProperty` | Either `property` or `external_column` |
| `external_column` | The column in your warehouse table that contains the key values, for warehouse attribute groups | `string` | Either `property` or `external_column` |
| `name` | The name of the attribute key (derived from `property` or `external_column` if not set) | `string` | ❌ |
| `description` | A description of the attribute key | `string` | ❌ |
| `owner` | The owner of the attribute key | `string` | ❌ |
| `ttl` | Time attributes for this key will live in the Profiles Store | `timedelta` | ❌ |

:::note
Earlier versions of the SDK used a `key` argument that accepted atomic properties only. It's deprecated: use `property` instead.
:::

Here's a full example using a property from a custom `user` entity:

```python
from datetime import timedelta
from snowplow_signals import AttributeKey, EntityProperty

customer_tier_attribute_key = AttributeKey(
    name="customer_tier_attribute_key",
    description="Attribute key for analyzing behavior by customer tier",
    property=EntityProperty(
        vendor="com.example",
        name="user",
        major_version=1,
        path="tier",
    ),
    owner="analytics-team@company.com",
    ttl=timedelta(days=365),
)
```

For [warehouse attribute groups](/docs/signals/attributes/warehouse-config/index.md), use `external_column` to define the key from the table column that contains the key values:

```python
from snowplow_signals import AttributeKey

customer_id_attribute_key = AttributeKey(
    external_column="CUSTOMER_ID",
    description="Attribute key for the customer ID column in the transactions table",
)
```

The key's `name` is set to the column name automatically. If you set both, they must match.

Custom attribute keys are used in attribute groups in the same way as built-in keys.

</TabItem>
</Tabs>
