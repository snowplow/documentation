---
title: "Migration guide for Utils"
sidebar_label: "Utils"
sidebar_position: 50
description: "Migration guide for upgrading the Snowplow Utils dbt package including breaking changes and configuration updates."
keywords: ["utils migration", "utils upgrade", "dbt utils version"]
content_type: how-to
---

### Upgrading to 1.2.0

Snowplow Utils 1.2.0 extends `require-dbt-version` to `[">=1.10.6", "<3.0.0"]` to unblock dbt Fusion (2.x) installation for downstream Snowplow packages, and updates macro argument schema types (`list[any]`, `dict[string, any]`) in `macros/utils/schema.yml` to eliminate Fusion `dbt1506` schema warnings.

Update `snowplow/snowplow_utils` to `1.2.0` in `packages.yml` and run `dbt deps`. No full refresh or model changes are required.

:::warning[Databricks Hive Metastore on dbt Fusion]
Do not run Databricks `hive_metastore` or `spark_catalog` deployments on dbt Fusion (2.x). Fusion metadata discovery can miss existing incremental manifests on Hive Metastore and rewind checkpoints. The runtime `on-run-start` safety guard lives in downstream packages such as `snowplow_unified`, not in `snowplow_utils`. Keep legacy Hive Metastore deployments on dbt Core 1.x or migrate to Unity Catalog before adopting dbt Fusion.
:::

### Upgrading to 1.1.1

Snowplow Utils 1.1.1 advances the incremental manifest checkpoint when a model finishes with a warning status. Update `snowplow/snowplow_utils` in `packages.yml` and run `dbt deps`. No full refresh is required.

### Upgrading to 1.1.0

If your project overrides `base_create_snowplow_events_this_run` and a model passes the new `event_filter` argument, add `event_filter=none` as the last parameter of your dispatched macro. Calls that omit the filter still use the original signature.

If your override delegates to the package implementation, forward `event_filter` to that implementation. If it builds its own SQL, apply `snowplow_utils.event_scan_filter(event_filter)` when a filter is set. On PostgreSQL and Redshift, apply the predicate after calculating the event's duplicate rank and count. The shredded entity join uses that count to match entity rows to events.

### Upgrading to 1.0.0

- Version 1.10.6 of `dbt-core` now required
- for a full upgrade walkthrough, please follow [official dbt guide](https://docs.getdbt.com/docs/dbt-versions/core-upgrade/upgrading-to-v1.10)
- Generic test arguments must be nested under arguments:
(see dbt’s guidance on the require_generic_test_arguments_property behavior change [here](
https://docs.getdbt.com/reference/global-configs/behavior-changes#generic-test-arguments-property))
- Adapter dbt-redshift 1.10.0+ is required for Redshift users
- Users unable to upgrade immediately may remain on v0.x, which receives critical bug fixes only

### Upgrading to 0.14.0

- Version 1.4.0 of `dbt-core` now required
- Any custom models using the `snowplow_incremental` materialization should be changed to use the `incremental` materialization with `snowplow_optimize=true` set in the model config. `snowplow_incremental` has been deprecated
- BigQuery incremental models now require the `upsert_date_key` config
- `snowplow_utils.type_string` it has been deprecated and should be replaced with `dbt.type_string()` for non-length specific calls, and `snowplow_utils.type_max_string` for redshift strings above 256 characters.
- `snowplow_utils.get_cluster_by` and `snowplow_utils.get_partition_by` they have been deprecated and should be replaced with `snowplow_utils.get_value_by_target_type` with arg names `bigquery_val`, `databricks_val` etc.
- `snowplow_utils.snowplow_is_incremental` has been deprecated and should be replaced with standard `is_incremental()` to align with removal of the custom materialization
- You must add the following to the top level of your project yaml to take advantage of our optimized incremental materialization
    ```yml title="dbt_project.yml"
    dispatch:
      - macro_namespace: dbt
        search_order: ['snowplow_utils', 'dbt']
    ```

### Upgrading to 0.13.0
- Version 1.3.0 of `dbt-core` now required
