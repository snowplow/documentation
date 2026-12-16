### Model the data

This step is optional, but it makes the next step easier. Without it, you can define the customer entity and attributes in CustomerLake directly on the `events` table, and write the session and user logic yourself. The rest of this guide uses the package's tables.

Install the [Unified Digital dbt package](/docs/modeling-your-data/modeling-your-data-with-dbt/dbt-models/dbt-unified-data-model/index.md). It supports Databricks and is part of a paid add-on. It builds these tables from the `events` table:

- `snowplow_unified_views`: one row per page view or screen view
- `snowplow_unified_sessions`: one row per session
- `snowplow_unified_users`: one row per user identifier
- `snowplow_unified_user_mapping`: links anonymous user identifiers to logged-in user IDs

The user mapping table is how anonymous activity is joined to a known user. When a visitor logs in, the package links their anonymous identifier to their user ID. This is called session stitching, and it's enough for the audience in the next step. Part 2 of this guide describes [Snowplow Identities](/docs/identities/index.md), which resolves identity across devices and platforms.
