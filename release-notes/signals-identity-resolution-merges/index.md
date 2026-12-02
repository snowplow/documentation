---
title: "Signals now combines attributes when Identities merges Snowplow IDs"
sidebar_label: "Signals combines merged Snowplow IDs"
keywords: ["snowplow signals", "identities", "identity resolution", "merges", "cross-device", "release notes"]
description: "When Identities merges two Snowplow IDs, Signals adds the attributes of the one that isn't kept to the one that's kept, so every identifier returns the whole person."
date: "2026-12-07"
category:
  - "Product news"
components:
  - "Signals"
  - "Identities"
---
{/* TODO: confirm the date once Identities sends merges to Signals for customers (identity/config/signals_enabled). */}

When a user logs in to their account on a new phone, the phone already has its own Snowplow ID. [Identities](/docs/identities/) merges it into the account's and keeps the older one. Until now, Signals kept the attributes calculated before the merge under the Snowplow ID that isn't kept, so the phone browsing from before the login was missing from the person's profile.

Signals now adds those attributes to the Snowplow ID that's kept, when it processes the event that carries the merge. Every lookup identifier linked to either Snowplow ID then returns the whole person, including identifiers that haven't appeared on an event since the merge, such as a hashed email the user gave a week ago.

![Diagram: on a laptop, earlier, the website's domain_userid d123, user_id u001, and hashed_email belong to sp_001. A new phone browses as domain_userid p456 under sp_002, then logs in with user_id u001. Identities merges sp_002 into sp_001, which is kept, and Signals adds sp_002's attribute values to sp_001. Every identifier, including the phone's p456, then reads the whole person.](images/cross-device.svg)

## What this means for your use cases

[Cross-device](/docs/signals/attributes/identity-resolution/#cross-device) is now supported: a user who browses on a new device and then logs in keeps all their activity in one profile. Returning visitors in [cross-domain](/docs/signals/attributes/identity-resolution/#cross-domain) journeys are supported for the same reason.

Most aggregations combine to the same result as if every event had counted toward one Snowplow ID. `most_frequent`, `least_frequent`, and `category_count` are approximate after a merge once either Snowplow ID has seen more than 100 different values. See [Cross-device](/docs/signals/attributes/identity-resolution/#cross-device) for how each aggregation combines.

## Limitations

* Identities sends merges to Signals only after Snowplow Support turns on merge sending for your pipeline. Contact Snowplow Support to request it.
* Merges from before Identities sent them to Signals stay split.
* A merge doesn't trigger interventions. If the combined values alone meet an intervention's criteria, it doesn't fire.

See [Known limitations](/docs/signals/attributes/identity-resolution/#known-limitations) for the full list.
