---
title: "Identities concepts"
sidebar_label: "Concepts"
date: "2025-02-25"
sidebar_position: 1
description: "Core concepts behind Snowplow Identities: identifiers, Snowplow IDs, merges, corrections, identity resolution, and time to live."
keywords: ["identities", "identity resolution", "identifiers", "Snowplow ID", "merges", "corrections", "time to live", "TTL"]
content_type: concept
---

import SchemaProperties from "@site/docs/reusable/schema-properties/_index.md"

Identities is based on several core concepts.
* **Identifiers** are the properties in the event payload that correspond to a user
* **A Snowplow ID** is a persistent, immutable identifier for a collection of linked identifiers that represent a single user
* **[Merges](/docs/identities/concepts/merges/index.md)** occur when identifiers link two previously separate Snowplow IDs together
* **[Unique identifiers](/docs/identities/concepts/unique-identifiers/index.md)** prevent incorrect merges when users share devices
* **[Corrections](/docs/identities/concepts/corrections/index.md)** change the graph in the background to keep it consistent, such as applying a merge that real-time processing missed
* **[Time to live](/docs/identities/concepts/time-to-live/index.md)** removes identifier values that haven't been seen for a configured number of days
* **[Cross-domain tracking](/docs/events/cross-navigation/index.md#identities-and-cross-domain-tracking)** resolves identity across sites with different cookie domains

## Identifiers

Identifiers are the properties in the event payload that Identities uses to resolve identity. They're key-value pairs. Each identifier has a type key, such as `domain_userid`, and a value that's the actual ID in the event payload, such as `a43eb2f1-...`.

You can configure identifiers from atomic event fields, or from a property inside an event or entity data structure. For example, you might add a hashed email address from a form submission event, or a global user ID from a custom user profile entity.

## Snowplow IDs

A Snowplow ID is a persistent, immutable identifier for a collection of linked identifiers that represent a single user.

When Identities receives a new identifier not found in another Snowplow ID, it creates a new Snowplow ID and links the identifier to it. The pipeline adds the Snowplow ID to the event in an [identity entity](#identity-entity).

In subsequent events, if the original identifier appears alongside new identifiers or identifier values, those are also linked to the same Snowplow ID. Events containing one or more of the linked identifiers will receive the same Snowplow ID.

### Example Snowplow ID creation

In this example, a user browses an ExampleCompany website anonymously, then logs in. Identities, running in the ExampleCompany Snowplow pipeline, is able to identify the events as belonging to the same user.

The configured identifiers for this example are:
- `domain_userid`: browser cookie ID from the web tracker
- `user_id`: the authenticated user's email address

During the anonymous browsing session, the only configured identifier in the events is the `domain_userid`. Since this is a new identifier, Identities creates a new Snowplow ID and links the identifier to it.

| Event property  | Value        |
| --------------- | ------------ |
| `domain_userid` | `4b0dfa-...` |
| `user_id`       | -            |

```mermaid
graph TD
    A(["domain_userid:<br/>4b0dfa-..."])
    B(("**Snowplow ID:<br/>sp_001**"))

    A --- B
```

After the user logs in, the next event contains both the `domain_userid` and their `user_id`. Identities finds the existing Snowplow ID via the `domain_userid` and adds the `user_id` to it.

| Event property  | Value               |
| --------------- | ------------------- |
| `domain_userid` | `4b0dfa-...`        |
| `user_id`       | `alice@company.com` |

```mermaid
graph TD
    A(["domain_userid:<br/>4b0dfa-..."])
    B(["user_id:<br/>alice@company.com"])
    C(("**Snowplow ID:<br/>sp_001**"))

    A --- C
    B --- C
```

All events associated with this user both pre- and post-login will have the same Snowplow ID `sp_001` attached in an identity entity.

## Identity resolution process

Identities stores the relationships between identifiers and Snowplow IDs using a graph-based model. This graph is the source of truth for identity resolution. It dynamically links and merges Snowplow IDs as new identifiers appear.

The identity resolution process for each event is as follows:
1. The Snowplow pipeline extracts the configured identifiers from the event payload
2. The pipeline sends the identifiers to the Identities service
3. The Identities service checks the graph for existing Snowplow IDs linked to the identifiers
4. Are any of the identifiers linked to existing Snowplow IDs?
   * No: Identities creates a new Snowplow ID, links all identifiers to it, and returns it
   * Yes: processing continues
5. Identities creates links to that Snowplow ID for any identifiers that aren't already linked
6. Do any of the identifiers have another linked Snowplow ID?
   * No: Identities returns the existing Snowplow ID
   * Yes: processing continues
7. Identities creates a merge relationship from the newer Snowplow ID to the older one
8. Identities returns the parent Snowplow ID and emits a merge event into the Snowplow pipeline to signal to downstream systems that a merge has occurred.

Identities resolves identity in real time. Each event is resolved against the current state of the graph, ensuring that the Snowplow ID reflects the most up-to-date identity information.

If the graph database is temporarily unavailable or slow to respond, Identities generates a deterministic fallback Snowplow ID linked to the event's identifiers, without looking up existing Snowplow IDs. Full identity resolution is deferred to avoid additional pipeline latency. Identities later applies any merge that the outage left behind as a [correction](/docs/identities/concepts/corrections/index.md).

Tracked events are sometimes delayed in arriving into your pipeline, for example due to network issues or offline tracking. When they're eventually processed, they're resolved against the current state of the identity graph.

### Fallback IDs and identifier priority

Each identifier has a priority that determines how the Snowplow ID is generated when Identities can't reach the graph database, e.g. during a traffic spike. Higher-priority identifiers are preferred when generating fallback IDs.

In normal operation, priority doesn't affect how Snowplow IDs are linked. All identifiers contribute equally to identity resolution.

## Identities and Signals

Identities is designed to work alongside [Snowplow Signals](/docs/signals/introduction/index.md). Signals can calculate attributes per Snowplow ID, using its built-in `snowplow_id` attribute key, and your application can read them by up to three lookup identifiers you choose, such as a `domain_userid` or a `user_id`.

To set it up, and to see the use cases it supports, such as anonymous to known and shared devices, see [Calculate attributes per person with identity resolution](/docs/signals/attributes/identity-resolution/index.md).

## Data types

Identities adds three data types to your enriched event stream: an identity entity attached to every resolved event, a merge event emitted when Snowplow IDs are combined, and a correction event emitted when a background correction changes the graph or retracts a failed merge.

### Identity entity

When Identities resolves identity for an event, it attaches an identity [entity](/docs/fundamentals/entities/index.md) to the event payload. This entity contains the Snowplow ID that the event was resolved to. For [most warehouses](/docs/api-reference/loaders-storage-targets/schemas-in-warehouse/index.md), you'll find it as `contexts_com_snowplowanalytics_snowplow_identity_2`.

<SchemaProperties
  overview={{entity: true}}
  example={{
    snowplow_id: "sp_abcdefabcdefabcdefabcdefab",
    created_at: "2024-01-15T10:30:00.000Z"
  }}
  schema={{ "$schema": "http://iglucentral.com/schemas/com.snowplowanalytics.self-desc/schema/jsonschema/1-0-0#", "type": "object", "self": { "vendor": "com.snowplowanalytics.snowplow", "name": "identity", "format": "jsonschema", "version": "2-0-0" }, "description": "Identity entity that is enriched onto events by Snowplow Identities", "properties": { "created_at": { "type": "string", "format": "date-time" }, "snowplow_id": { "type": "string", "maxLength": 29, "pattern": "^sp_[A-Za-z2-7]{26}$" } }, "required": ["snowplow_id", "created_at"], "additionalProperties": false }} />

### Merge events

When a merge occurs, Identities emits a [self-describing event](/docs/fundamentals/events/index.md#self-describing-events) into the enriched event stream. Downstream consumers such as the [Identities dbt package](/docs/identities/data-models/index.md) use these events to keep identity mappings up to date.

The `merges` array contains **all** Snowplow IDs that have ever been merged into the current `snowplow_id`, not just the IDs involved in the most recent merge. This gives downstream consumers the complete merge history for a given Snowplow ID in a single event.

<SchemaProperties
  overview={{event: true}}
  example={{
    snowplow_id: "sp_abcdefabcdefabcdefabcdefab",
    created_at: "2024-01-15T10:30:00.000Z",
    merges: ["sp_zyxwvuzyxwvuzyxwvuzyxwvuzy"],
    merged: [{
      snowplow_id: "sp_zyxwvuzyxwvuzyxwvuzyxwvuzy",
      created_at: "2024-01-10T08:00:00.000Z",
      merged_at: "2024-01-15T10:30:00.000Z",
      triggering_event_id: "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
    }]
  }}
  schema={{ "$schema": "http://iglucentral.com/schemas/com.snowplowanalytics.self-desc/schema/jsonschema/1-0-0#", "type": "object", "self": { "vendor": "com.snowplowanalytics.snowplow", "name": "identity_merge", "format": "jsonschema", "version": "2-0-0" }, "description": "Event emitted when Snowplow Identities merges user identities", "properties": { "merged": { "type": "array", "items": { "type": "object", "required": ["snowplow_id", "created_at", "merged_at", "triggering_event_id"], "properties": { "merged_at": { "type": "string", "format": "date-time" }, "created_at": { "type": "string", "format": "date-time" }, "snowplow_id": { "type": "string", "maxLength": 29, "pattern": "^sp_[A-Za-z2-7]{26}$" }, "triggering_event_id": { "type": "string", "maxLength": 36 } }, "additionalProperties": false }, "description": "Detailed info about merged identities" }, "merges": { "type": "array", "items": { "type": "string" }, "description": "List of merged identity IDs" }, "created_at": { "type": "string", "format": "date-time", "description": "When the parent identity was created" }, "snowplow_id": { "description": "The parent/surviving identity ID", "type": "string", "maxLength": 29, "pattern": "^sp_[A-Za-z2-7]{26}$" } }, "required": ["snowplow_id", "created_at", "merges", "merged"], "additionalProperties": false }} />

### Correction events

<AppliesTo feature="identities-corrections" />

When a [correction](/docs/identities/concepts/corrections/index.md) changes the graph, or retracts a failed merge, Identities emits a correction event into the enriched event stream. For any merge the correction made, Identities also emits a merge event. Because the merge event is also emitted, downstream consumers need no change to follow the merge. The correction event carries the same `snowplow_id`, `created_at`, `merges`, and `merged` fields as a merge event. In the `merged` array of a merge event, the entry for a merge that a correction made carries the `correction_id` as its `triggering_event_id`, where an entry for a real-time merge carries the `event_id` of the event that caused it.

The `affected_snowplow_ids` array lists the Snowplow IDs this correction changed, while `merges` holds the full merge history of the surviving `snowplow_id`.

<AppliesTo feature="identities-failed-merge-corrections" />

A correction of type `"failed_merge"` retracts a failed merge, so its `merges` and `merged` are empty, and `affected_snowplow_ids` holds the Snowplow ID that Identities answered with and the one that the graph refused. See [How Identities retracts a failed merge](/docs/identities/concepts/corrections/index.md#how-identities-retracts-a-failed-merge).

<SchemaProperties
  overview={{event: true}}
  example={{
    correction_id: "0193b2c4-7d1e-7a2b-9c3d-4e5f6a7b8c9d",
    type: "late_merge",
    source: "automatic",
    applied_at: "2024-01-16T09:12:00.000Z",
    snowplow_id: "sp_abcdefabcdefabcdefabcdefab",
    created_at: "2024-01-15T10:30:00.000Z",
    merges: ["sp_zyxwvuzyxwvuzyxwvuzyxwvuzy"],
    merged: [{
      snowplow_id: "sp_zyxwvuzyxwvuzyxwvuzyxwvuzy",
      created_at: "2024-01-15T10:30:05.000Z",
      merged_at: "2024-01-16T09:12:00.000Z",
      triggering_event_id: "0193b2c4-7d1e-7a2b-9c3d-4e5f6a7b8c9d"
    }],
    affected_snowplow_ids: ["sp_zyxwvuzyxwvuzyxwvuzyxwvuzy"]
  }}
  schema={{"$schema": "http://iglucentral.com/schemas/com.snowplowanalytics.self-desc/schema/jsonschema/1-0-0#", "type": "object", "self": {"vendor": "com.snowplowanalytics.snowplow", "name": "identity_correction", "format": "jsonschema", "version": "1-0-1"}, "description": "Event emitted when Snowplow Identities applies a correction to the identity graph", "properties": {"correction_id": {"type": "string", "maxLength": 36, "pattern": "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$", "description": "The correction this event reports. Equal to this event's event_id and to the triggering_event_id of the merge rows the correction wrote"}, "type": {"type": "string", "maxLength": 64, "description": "The class of correction, as the identity service names it. late_merge or failed_merge today; new classes need no schema change"}, "source": {"type": "string", "maxLength": 64, "description": "Who filed the correction, as the identity service names it. automatic today; new sources need no schema change"}, "applied_at": {"type": "string", "format": "date-time", "description": "When the correction changed the graph"}, "snowplow_id": {"type": "string", "maxLength": 29, "pattern": "^sp_[A-Za-z2-7]{26}$", "description": "The parent/surviving identity ID"}, "created_at": {"type": "string", "format": "date-time", "description": "When the parent identity was created"}, "merges": {"type": "array", "items": {"type": "string", "maxLength": 29, "pattern": "^sp_[A-Za-z2-7]{26}$"}, "description": "List of merged identity IDs"}, "merged": {"type": "array", "items": {"type": "object", "required": ["snowplow_id", "created_at", "merged_at", "triggering_event_id"], "properties": {"merged_at": {"type": "string", "format": "date-time", "description": "When this identity was merged into snowplow_id"}, "created_at": {"type": "string", "format": "date-time", "description": "When this identity was created"}, "snowplow_id": {"type": "string", "maxLength": 29, "pattern": "^sp_[A-Za-z2-7]{26}$", "description": "The merged identity ID"}, "triggering_event_id": {"type": "string", "maxLength": 36, "description": "The event that caused this merge. Equal to correction_id for merges this correction wrote"}}, "additionalProperties": false}, "description": "Detailed info about merged identities"}, "affected_snowplow_ids": {"type": "array", "items": {"type": "string", "maxLength": 29, "pattern": "^sp_[A-Za-z2-7]{26}$"}, "description": "The roots this correction merged into snowplow_id. Their subtrees now resolve to snowplow_id; each appears in merged with triggering_event_id equal to correction_id unless it was pruned since"}, "refused_snowplow_ids": {"type": ["array", "null"], "items": {"type": "string", "maxLength": 29, "pattern": "^sp_[A-Za-z2-7]{26}$"}, "description": "Roots the merge guard refused to merge. Absent or null when the guard accepted every root. For a failed-merge correction, the child the database refused to merge into snowplow_id"}, "triggering_event_ids": {"type": ["array", "null"], "maxItems": 100, "items": {"type": "string", "maxLength": 36}, "description": "The events whose identity context listed the merge this correction concerns, the group's first event first, at most 100 of them. Every affected event carries snowplow_id as its parent and the child under merged in its identity context, which is how a consumer finds the complete set. For a failed-merge correction, the events whose listed merge the database refused for a unique conflict across trees; the first one is the triggering_event_id the merge row would have carried, and the failed-merge correction id derives from it. For a late merge, the events whose listed merges the database refused because another write moved a root first, and that this correction later joined. Absent or null on a late merge that detection or backfill found and that no refused listed merge joined"}}, "required": ["correction_id", "type", "source", "applied_at", "snowplow_id", "created_at", "merges", "merged", "affected_snowplow_ids"], "additionalProperties": false}} />
