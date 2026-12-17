---
title: "Identities data models"
sidebar_label: "Data models"
sidebar_position: 4
description: "The Snowplow Identities dbt package provides incremental models for identity resolution, mapping, and audit."
keywords: ["identities", "dbt", "identity resolution", "data model"]
date: "2026-03-05"
content_type: landing
---

Identities includes a [dbt package](/docs/modeling-your-data/modeling-your-data-with-dbt/dbt-models/dbt-identities-data-model/index.md) to help you get value from your [Identities data](/docs/identities/concepts/index.md#data-types). It transforms the raw identity entities and merge events in your warehouse into a set of derived tables for current identity resolution and identifier lookup, with a retained merge-event log.

The Identities dbt package is standalone from our other dbt packages.

Identities also emits a merge event for every merge a [correction](/docs/identities/concepts/corrections/index.md) makes, so the package handles late merges with no change. To find out which merges were late, query the [correction events](/docs/identities/concepts/index.md#correction-events) instead.

Check out the [Identities dbt package overview](/docs/modeling-your-data/modeling-your-data-with-dbt/dbt-models/dbt-identities-data-model/index.md) for more information.
