---
title: "Identity graph corrections"
sidebar_label: "Corrections"
sidebar_position: 50
date: "2026-11-18"
description: "Snowplow Identities applies merges it missed during extreme concurrency or after an incident, and emits a correction event so your warehouse knows what changed."
keywords: ["identities", "identity resolution", "corrections", "late merge", "correction event", "eventual consistency", "graph quality"]
content_type: concept
---

A correction is a graph consistency change that Identities applies in the background in case the real-time processing missed it. Corrections are how Identities manages the quality of the identity graph. Under normal operation, every [merge](/docs/identities/concepts/merges/index.md) happens as Identities processes the event. Two situations can leave a merge behind. One is extreme concurrency, when a user's events reach more than one instance of Identities at the same moment. The other is post-incident recovery, after the graph database was unavailable or slow. A late-merge correction applies the missed merge later and announces the repair to your warehouse in a correction event, so the graph is eventually consistent.

<AppliesTo feature="identities-corrections" />

:::note[No action needed]
Identities applies late-merge corrections automatically, and it emits a merge event for every merge they make, so there is nothing to change in your models. To find out which merges were late, query the correction events instead. The Identities dbt package also applies failed-merge corrections. If you build your own models, handle them as described in [How Identities retracts a failed merge](#how-identities-retracts-a-failed-merge).
:::

Events already in your warehouse keep the Snowplow ID that Identities assigned to them. The merge event maps them to the surviving Snowplow ID, as for any other merge.

## How a late merge happens

Identities runs on more than one instance. Each instance resolves events against the graph as it sees it at that moment, and it doesn't see the links another instance is still writing. When two instances resolve events for the same user at the same moment, each can link the same identifier to a different Snowplow ID. Neither instance sees the other's link, so neither merges the two Snowplow IDs. This is a late merge: a merge that should have happened as Identities processed the event, but didn't.

In this example, a user has browsed the ExampleCompany website anonymously, so `sp_001` holds their `domain_userid`. The same user has also used the ExampleCompany mobile app anonymously, so `sp_002` holds their `apple_idfv`. The user then logs in on both devices within the same second:

1. The web event carries `domain_userid` and `user_id`. The mobile event carries `apple_idfv` and the same `user_id`. Instance A receives the web event and instance B receives the mobile event.
2. Instance A links `user_id` to `sp_001`. Instance B links `user_id` to `sp_002`. Neither instance sees the other's link yet, so neither plans a merge.
3. Identities detects, in the background, that both `sp_001` and `sp_002` hold `user_id`, and creates a correction.
4. The correction merges `sp_002` into `sp_001`, because `sp_001` is older, and Identities emits a correction event.

Before the correction, the graph holds two Snowplow IDs that share `user_id`:

```mermaid
graph LR
    A(["domain_userid:<br/>4b0dfa-..."])
    B(["user_id:<br/>alice@company.com"])
    C(["apple_idfv:<br/>6d920c-..."])
    P1(("**Snowplow ID:<br/> sp_001**"))
    P2(("**Snowplow ID:<br/> sp_002**"))

    A --- P1
    B --- P1
    B --- P2
    C --- P2
```

After the correction, all three identifiers resolve to `sp_001`, and future events for the user carry `sp_001` in their identity entity:

```mermaid
graph LR
    A(["domain_userid:<br/>4b0dfa-..."])
    B(["user_id:<br/>alice@company.com"])
    C(["apple_idfv:<br/>6d920c-..."])
    P1(("**Snowplow ID:<br/> sp_001**"))
    P2(("**Snowplow ID:<br/> sp_002**"))

    A --- P1
    B --- P1
    B --- P2
    C --- P2
    P2 -. merged by correction .-> P1
```

## What a correction changes

A late-merge correction applies the merge that real-time processing missed. It:

* Uses the same rules as a real-time merge, so it merges the Snowplow IDs that share the identifier into the oldest of them
* Respects the merge limit, which caps how many Snowplow IDs can merge into one, and [unique identifiers](/docs/identities/concepts/unique-identifiers/index.md)
* Never creates a Snowplow ID and never changes the value of an existing Snowplow ID
* Never rewrites an earlier merge

A Snowplow ID that these rules refuse stays separate. Identities emits a late-merge correction event only when the correction changed the graph. Detection and application run in the background, so some time passes between the concurrent events and the correction. During that time, events for the user carry whichever Snowplow ID their identifiers resolve to.

## How Identities retracts a failed merge

<AppliesTo feature="identities-failed-merge-corrections" />

A failed-merge correction tells your warehouse which events relied on a merge that didn't happen. Your models can then attribute those events to the right person.

Identities assigns each event a Snowplow ID, in the identity entity, before it writes to the graph. When the identifiers of an event belong to two Snowplow IDs, Identities assigns the older one and plans to merge the other one into it. In rare cases, the graph refuses that merge, because another instance wrote a conflicting [unique identifier](/docs/identities/concepts/unique-identifiers/index.md) at the same moment. For example:

1. `sp_001` holds a `domain_userid` and the `user_id` `alice@company.com`. `sp_002` holds an `apple_idfv`.
2. An event carries the `domain_userid` of `sp_001` and the `apple_idfv` of `sp_002`. Instance A assigns `sp_001` and plans to merge `sp_002` into it.
3. At the same moment, instance B links the `user_id` `bob@company.com` to `sp_002`.
4. `sp_001` and `sp_002` hold different values of `user_id`, so they belong to different people, and the graph refuses the merge. Identities doesn't merge them.

Identities then emits a correction event of type `"failed_merge"`:

* `snowplow_id` is the Snowplow ID that Identities assigned to the event, `sp_001`
* `refused_snowplow_ids` holds the Snowplow ID that the graph refused, `sp_002`
* `affected_snowplow_ids` holds both, `sp_001` and `sp_002`
* `merges` and `merged` are empty, because a failed-merge correction merges nothing and doesn't change the graph
* `triggering_event_ids` holds one event: the first event that Identities assigned while planning this merge

Identities emits one failed-merge correction for each pair of Snowplow IDs, and no merge event. A later event that Identities assigns while planning the same failed merge gets no new correction event. The correction event can arrive before or after the events it retracts.

<AppliesTo feature="dbt-identities-failed-merge-corrections" />

The Identities [dbt package](/docs/identities/data-models/index.md) applies failed-merge corrections. It keeps the identifiers of the refused Snowplow ID off the Snowplow ID that Identities assigned, so in the example, the `apple_idfv` stays with `sp_002`.

If you build your own models, find the affected events from the correction event. `triggering_event_ids` names the first one. If your identity entity has a `merged` field, the correction also affects every event with the same `snowplow_id` that lists the refused Snowplow ID in `merged`. Without `merged`, the first event is the only one you can link to the failed merge.

If the merge limit refuses a merge, Identities doesn't retract it. The limit caps the size of a graph, and doesn't mean that the Snowplow IDs belong to different people.

## Recognize a correction in your warehouse

A [correction event](/docs/identities/concepts/index.md#correction-events) arrives in your enriched event stream the same way as a [merge event](/docs/identities/concepts/index.md#merge-events) does. It carries the Snowplow IDs the correction applied. For a late merge, that's the surviving Snowplow ID and every Snowplow ID merged into it, in the same `snowplow_id`, `merges`, and `merged` fields as a merge event. Identities also emits a merge event for the same merge, so a model that already handles merge events needs no change. Note that the two events can arrive in either order. Query correction events to find out which merges were late and what each correction changed.

A correction event also carries these fields, which a merge event doesn't have:

* `correction_id` identifies the correction and equals the event's `event_id`
* `type` names the class of correction, `"late_merge"` for a late merge and `"failed_merge"` for a [failed merge](#how-identities-retracts-a-failed-merge)
* `source` names who found the correction, `"automatic"` for a correction that Identities found itself
* `affected_snowplow_ids` lists the Snowplow IDs this correction changed, as opposed to the full merge history in `merges`. For a `"failed_merge"` correction, it holds the assigned and the refused Snowplow ID.
* `refused_snowplow_ids` lists the Snowplow IDs that the merge rules or the graph refused, when there are any
* `triggering_event_ids` holds one event, the first event that Identities assigned while planning the merge this correction concerns, when there is one
* `applied_at` is when the correction changed the graph, or, for a `"failed_merge"` correction, when Identities filed it. The event's `true_tstamp` and `derived_tstamp` carry the same value.

In the `merged` array of a merge event, the entry for a merge that a correction made carries the `correction_id` as its `triggering_event_id`, where an entry for a real-time merge carries the `event_id` of the event that caused it.

The Identities [dbt package](/docs/identities/data-models/index.md) handles late merges through the respective merge events, and failed merges through the correction events. See [Merges](/docs/identities/concepts/merges/index.md) for how a real-time merge works, and [Identity resolution process](/docs/identities/concepts/index.md#identity-resolution-process) for how Identities resolves each event.
