---
title: "Define attributes in Signals"
sidebar_position: 20
sidebar_label: "Attributes overview"
description: "Define attributes within attribute groups to calculate behavioral data from real-time streams or your warehouse, then test and publish the configuration to Signals."
keywords: ["attributes", "attribute groups", "attribute keys", "warehouse configuration", "configuration workflow", "publish"]
date: "2026-03-03"
content_type: landing
pagination_prev: signals/attributes/warehouse-config/index
---

[Attributes](/docs/signals/concepts/index.md#attribute-groups) are the behavioral facts you want Signals to calculate, such as a user's page view count or lifetime value. You define attributes within attribute groups, then publish the groups so Signals starts populating the Profiles Store.

You can define attributes in Console, with the [Python SDK](/docs/signals/connection/reference/index.md#python-sdk), or with your coding agent through the [Snowplow MCP server](/docs/ai/snowplow-mcp/index.md). The Node.js SDK only retrieves attribute values.

| I want to | Go to |
| --- | --- |
| Choose the identifier attributes are calculated against | [Choose an attribute key](/docs/signals/attributes/attribute-keys/index.md) |
| Create an attribute group, test it, and publish it | [Define attribute groups](/docs/signals/attributes/attribute-groups/index.md) |
| Set the aggregation, events, property, period, and criteria for an attribute | [Configure attributes](/docs/signals/attributes/attributes/index.md) |
| Calculate a value from other attributes in the group, such as a ratio | [Add formula attributes](/docs/signals/attributes/attribute-groups/index.md#add-formula-attributes) |
| Sync pre-calculated values from a warehouse table | [Sync warehouse tables to Signals](/docs/signals/attributes/warehouse-config/index.md) |
| Calculate attributes per person across devices and identifiers | [Calculate attributes per person with identity resolution](/docs/signals/attributes/identity-resolution/index.md) |
| Reduce the memory your attribute groups use in the Profiles Store | [Reduce Profiles Store memory](/docs/signals/attributes/reduce-profiles-store-memory/index.md) |
| Version, unpublish, or delete an attribute group | [Publish and manage Signals configuration](/docs/signals/publish/index.md) |
| Score how likely each session is to reach a goal, such as a purchase | [Define predictive attributes in Signals](/docs/signals/predictive-attributes/index.md) |

To consume the calculated values in your applications, see [Use in your application](/docs/signals/applications/index.md).

## Plan an attribute group

Make the decisions for an attribute group in this order, because each one limits the next:

1. **Attribute key**: the identifier Signals calculates attributes against, such as a session, a device, a logged-in user, or a person. Your application reads the attributes by the same key. See [Choose an attribute key](/docs/signals/attributes/attribute-keys/index.md).
2. **Data source**: a real-time event stream, optionally with a backfill from your warehouse, or a pre-calculated [warehouse table](/docs/signals/attributes/warehouse-config/index.md). Attribute groups keyed on `snowplow_id` can only use the event stream.
3. **Attributes**: for a stream source, the [attributes](/docs/signals/attributes/attributes/index.md) to calculate. For a warehouse source, the table columns to sync.

[Define attribute groups](/docs/signals/attributes/attribute-groups/index.md) walks through these decisions in Console and with the Python SDK, then tests and publishes the group.

## Ways to define attributes

Each page in this section documents two approaches side by side, using tabs:

* **[Snowplow Console](https://console.snowplowanalytics.com)**: a UI for defining and managing attribute configurations. Navigate to the **Signals** section, and use the **Attribute groups**, **Attribute keys**, and **Services** pages to create and manage your configuration.
* **[Signals Python SDK](https://pypi.org/project/snowplow-signals/)**: define and publish attribute configurations programmatically from a notebook or script. Start by [connecting to Signals](/docs/signals/connection/index.md).

You can also use the [Signals API](/docs/signals/connection/index.md#signals-api) to interact with Signals directly over HTTP.

To define attributes by describing them in plain language, use the [Snowplow Assistant](/docs/ai/console-agent/index.md) in Console, or connect your own AI assistant to the [Snowplow MCP server](/docs/ai/snowplow-mcp/index.md). The assistant drafts, tests, and publishes attribute groups and services for you. In a coding agent, run `npx plugins add snowplow/skills` to install the MCP server and the Snowplow [skills](/docs/ai/skills/index.mdx). See the [conversational Signals tutorial](/tutorials/signals-mcp/introduction) for a walkthrough.

![Signals section of the Console navigation sidebar showing Overview, Attribute groups, Services, Attribute keys, and Interventions as menu items](../images/console-navbar.png)
