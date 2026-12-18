---
title: "Introduction to Snowplow Identities"
sidebar_label: "Identities"
date: "2025-02-25"
sidebar_position: 6.5
description: "Snowplow Identities provides real-time identity resolution, stitching user identifiers together to create unified Snowplow IDs."
keywords: ["identities", "identity resolution", "identity stitching", "snowplow_id"]
content_type: concept
---


<Availability
  available={['cloud', 'pmc', 'addon']}
  note="Identities is a paid addon for Snowplow CDI."
/>

Snowplow Identities provides real-time identity resolution. It stitches together user identifiers to create a unified view of each user, and adds a unified `snowplow_id` to each event.

Identities allows you to:
* Attribute anonymous events to authenticated users, both within the same session and across sessions and devices
* Connect behavior across web, iOS, and Android apps, when users authenticate with the same credentials on different platforms
* Build on [cross-navigation tracking](/docs/events/cross-navigation/index.md) to identify users across domains
* Distinguish between separate users sharing the same device

Use the provided Identities data models to build identifier mapping tables. These tables help with key use cases such as marketing attribution, conversion funnel analysis, multi-touchpoint reporting, audience targeting, feature engineering, and personalization.

:::note[Deployment support]
Identities is available on Cloud, and on AWS and GCP via [Private Managed Cloud](/docs/get-started/private-managed-cloud/index.md). Azure isn't supported.
:::

## How Identities fits into the Snowplow pipeline

Identity resolution happens in real time as part of the [event enrichment process](/docs/fundamentals/index.md).

![Diagram showing where Identities fits into the Snowplow pipeline](./images/identities-pipeline.png)

After all other configured enrichments run, the pipeline sends user identifiers in the event payload to the Identities service. It either links the identifiers to an existing Snowplow ID, or creates a new one. Enrich then adds the resolved Snowplow ID to the event in an [identity entity](/docs/identities/concepts/index.md#identity-entity).

Some incoming identifiers will reveal that two previously separate Snowplow IDs actually belong to the same user. Identities will merge them in its graph database, and emit a [merge event](/docs/identities/concepts/index.md#merge-events) directly into your enriched event stream. Identities also manages the quality of the graph in the background: when it misses a merge, a [correction](/docs/identities/concepts/corrections/index.md) applies it later and emits a [correction event](/docs/identities/concepts/index.md#correction-events).

Your Identities infrastructure is deployed into the same cloud as your pipeline. The core components are:
* **Identities API**: used for identity operations
* **Managed Postgres database**: persists the identity graph and performs graph operations. Snowplow uses [Aurora](https://aws.amazon.com/rds/aurora/) on AWS and [AlloyDB](https://cloud.google.com/products/alloydb) on GCP.

## Get started with Identities

Identities is self-serviceable from [Console](/docs/identities/configuration/index.md) within its [supported scale](/docs/identities/configuration/index.md#supported-scale).

To use Identities, start by deciding which user identifiers are most relevant to your use cases. Identities supports standard Snowplow identifiers such as `user_id` and `domain_userid`, as well as custom identifiers derived from any field in the event payload. Because your choice of identifiers affects both resolution quality and cost, follow the guidance in [choosing identifiers](/docs/identities/configuration/choosing-identifiers/index.md) before you configure them.

After configuring Identities, set up the [Identities dbt package](/docs/identities/data-models/index.md) to create your identity tables. To check how your identity graph is developing, see [Monitor your identity graph](/docs/identities/monitoring/index.md).

## Fulfill GDPR erasure requests

Identities exposes an API to remove a user's entries from the identity graph. See [Erasure](/docs/identities/erasure/index.md) for what it does and how to call it.

## Look up Snowplow IDs

Identities exposes an API to look up the Snowplow IDs that the identity graph holds for known identifiers, without sending events through the pipeline. See [Lookup](/docs/identities/lookup/index.md) for what it returns and how to call it.
