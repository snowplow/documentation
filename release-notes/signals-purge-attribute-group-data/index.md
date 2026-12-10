---
title: "New in Signals: purge the stored data of unpublished attribute group versions"
sidebar_label: "Purge attribute group data"
description: "Delete the stored values of an unpublished attribute group version from the Profiles Store, in Console or with the Python SDK, instead of waiting for its TTLs to run out."
keywords: ["snowplow signals", "profiles store", "purge data", "attribute groups", "release notes"]
date: "2026-12-10"
category:
  - "Release notes"
components:
  - "Signals"
---
You can now delete the stored values of an unpublished attribute group version from the Profiles Store. After you replace an attribute group with a smaller version and unpublish the old one, purging frees the old version's memory at once, instead of as its TTLs and periods run out.

In Console, open the unpublished version, click the `⋮` button, and select **Purge data**. With the Python SDK, version 0.6.0 or later, call `purge_attribute_group_data()`, and `get_attribute_group_data_status()` to follow the deletion.

Signals keeps the values of attributes that a published attribute group version shares with the purged one, because their definitions are the same. The deletion runs in the background, one attribute group version at a time. Purged values can't be restored.

See [Purge the old version's stored data](/docs/signals/attributes/reduce-profiles-store-memory/#purge-the-old-versions-stored-data).
