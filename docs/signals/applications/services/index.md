---
title: "Define services"
sidebar_label: "Define services"
sidebar_position: 30
description: "Services group multiple versioned attribute groups into stable consumption interfaces for applications. Create and manage services to control which attribute versions your applications use."
keywords: ["services", "attribute group versioning", "stable interfaces", "python sdk services", "service configuration"]
date: "2026-12-04"
content_type: how-to
---

```mdx-code-block
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
```

[Services](/docs/signals/concepts/index.md#services) group attribute groups together for serving to your applications. They provide a stable interface for [retrieving attributes](/docs/signals/applications/retrieve-attributes/index.md): we strongly recommend using services in production applications.

The Node.js SDK reads services but can't create them. Use Console or the Python SDK to define services.

All attribute groups in a service must use the same attribute key. A service can include both stream attribute groups and [warehouse attribute groups](/docs/signals/attributes/warehouse-config/index.md) with that key, and one request to the service returns the real-time and warehouse attributes for that user together.

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

To create a service, go to **Signals** > **Services** in Snowplow Console and follow the instructions.

![Create service form with name, description, owner, and attribute group selection](../../images/service-create.png)

To configure a service, you'll need to specify:
* A unique name
* An optional description
* The email address of the primary owner or maintainer
* Which attribute groups to include

</TabItem>
<TabItem value="sdk" label="Python SDK">

Use the `Service` class to define a service. You can refer to attribute groups either by passing the objects directly, or by name and version using a dictionary:

```python
from snowplow_signals import Service

# Refer to attribute groups by name and version
my_service = Service(
    name='my_service',
    description='A collection of attribute groups',
    owner="user@company.com",
    attribute_groups=[
        {"name": "user_attributes", "version": 2},
        {"name": "session_attributes", "version": 1},
    ],
)

# Or pass the objects directly
my_service = Service(
    name='my_service',
    description='A collection of attribute groups',
    owner="user@company.com",
    attribute_groups=[
        my_attribute_group,
        another_attribute_group,
    ],
)
```

This table lists all available arguments for a `Service`:

| Argument | Description | Type | Required? |
| --- | --- | --- | --- |
| `name` | The name of the service | `string` | ✅ |
| `description` | A description of the service | `string` | ❌ |
| `owner` | The owner of the service | `string` | ✅ |
| `attribute_groups` | List of attribute groups with optional version specification | list of `AttributeGroup` or dict | ❌ |
| `access_mode` | Who can read the service: `authenticated` (the default) or `public`. See [Control who can read a service](#control-who-can-read-a-service) | `string` | ❌ |

</TabItem>
</Tabs>

## Versioning

When choosing which attribute groups to include, you'll select a specific version of each attribute group.

Services themselves are not versioned. You can update them to use different attribute groups, or different attribute group versions, at any time.

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

![Service configuration showing selected attribute groups with version numbers](../../images/service-groups.png)

</TabItem>
<TabItem value="sdk" label="Python SDK">

Specify the version of each attribute group in the `attribute_groups` list using a dictionary with `name` and `version` keys, or by using a versioned `AttributeGroup` object directly.

</TabItem>
</Tabs>

## Control who can read a service

Each service has an access mode that decides who can read its attributes:

* `authenticated`: reading the service requires a Snowplow API token, so only your own backend can read it. In Console, this is **Private**. This is the default.
* `public`: websites and mobile apps can also read the service directly, without a token, for one UUID identifier at a time. In Console, this is **Public**.

Anyone who has an identifier can read its attributes from a public service, so only make a service public if all of its attributes are safe to show to the user they describe. To set the access mode and read a public service, see [Retrieve from a website or mobile app](/docs/signals/applications/retrieve-attributes/index.md#retrieve-from-a-website-or-mobile-app).

## Manage services

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

Console publishes services as soon as you create them. They're a wrapper for consuming calculated attributes, and don't cause any additional processing themselves.

To edit a service definition, go to the service details page and click the **Edit** button.

To delete a service, go to the service details page and click the `⋮` button, then choose **Delete**.

![Signals service details page in Snowplow Console showing the Edit button and the three-dot overflow menu expanded with the Delete option](../../images/service-edit-delete.png)

</TabItem>
<TabItem value="sdk" label="Python SDK">

Services you define with the Python SDK aren't published until you call `publish()`.

```python
import os
from snowplow_signals import Signals

sp_signals = Signals(
    api_url=os.environ["SIGNALS_API_URL"],
    api_key=os.environ["SNOWPLOW_API_KEY"],
    api_key_id=os.environ["SNOWPLOW_API_KEY_ID"],
    org_id=os.environ["SNOWPLOW_ORG_ID"],
)

# my_service and my_other_service: Service objects defined earlier on this page
sp_signals.publish([
    my_service,
    my_other_service,
])
```

</TabItem>
</Tabs>
