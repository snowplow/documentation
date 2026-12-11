---
title: "Identities: failed-merge corrections for correct attribution"
sidebar_label: "Identities failed-merge corrections"
description: "Keep events attributed to the right person when a merge fails"
keywords: ["identities", "corrections", "failed merge", "correction event", "identity resolution"]
date: "2026-12-10"
category:
  - "Product news"
  - "Release notes"
components:
  - "Data models"
  - "Identities"
---

Identities assigns each event a Snowplow ID before it writes to the graph. In rare cases, another instance writes a conflicting unique identifier at the same moment, and the graph refuses a merge that Identities already relied on. With this release, Identities tells your warehouse about it: a [failed-merge correction](/docs/identities/concepts/corrections/#how-identities-retracts-a-failed-merge) names the Snowplow ID that Identities assigned and the Snowplow ID that the graph refused. Failed-merge corrections are available from Identities 2.1.0.

For example, an event carries a `domain_userid` of one person and an `apple_idfv` of another. Identities assigns the first person's Snowplow ID and plans to merge the second into it. If the second Snowplow ID meanwhile receives a different `user_id`, the two belong to different people, and Identities emits a correction event of type `"failed_merge"` instead of a merge event.

The Identities dbt package applies failed-merge corrections from version 0.3.0, so the identifiers of the refused Snowplow ID stay with it. If you build your own models, see [Corrections](/docs/identities/concepts/corrections/#how-identities-retracts-a-failed-merge) for how to find the affected events.
