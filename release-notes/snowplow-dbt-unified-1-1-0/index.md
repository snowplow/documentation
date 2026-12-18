---
title: "Snowplow Unified Digital 1.1.0 adds dbt Fusion support"
sidebar_label: "Unified Digital 1.1.0"
description: "Run Snowplow Unified Digital 1.1.0 with dbt Fusion (2.x) on Snowflake, BigQuery, and Databricks Unity Catalog, with in-place incremental continuity from dbt Core 1.x."
keywords: ["Unified Digital", "dbt Unified", "dbt Fusion", "dbt 2.0", "Snowflake", "BigQuery", "Databricks Unity Catalog", "1.1.0"]
date: "2026-12-18"
category:
  - "Release notes"
  - "Product news"
components:
  - "Data models"
platforms:
  - "Snowflake"
  - "BigQuery"
  - "Databricks"
---

[Snowplow Unified Digital 1.1.0](https://github.com/snowplow/dbt-snowplow-unified/releases/tag/1.1.0) adds dbt Fusion (2.x) support on Snowflake, BigQuery, and Databricks Unity Catalog. Existing dbt Core 1.x deployments on those warehouses can move to dbt Fusion in place without a full refresh or table rebuild.

The companion [Snowplow Utils 1.2.0](https://github.com/snowplow/dbt-snowplow-utils/releases/tag/1.2.0) release extends `require-dbt-version` to `[">=1.10.6", "<3.0.0"]` to unblock dbt Fusion installation for downstream packages and updates macro argument schema types to resolve Fusion validation warnings.

## Supported warehouses on dbt Fusion

Snowplow Unified Digital 1.1.0 supports dbt Fusion (2.x) on Snowflake, BigQuery, and Databricks with Unity Catalog. On dbt Core 1.10.6 and later 1.x releases, all six supported warehouses continue to run as before:

- Snowflake: supported on dbt Core 1.x and dbt Fusion
- BigQuery: supported on dbt Core 1.x and dbt Fusion
- Databricks (Unity Catalog): supported on dbt Core 1.x and dbt Fusion when both the profile `catalog` and `snowplow__databricks_catalog` point to a Unity Catalog name
- Databricks (legacy Hive Metastore), Redshift, PostgreSQL, and Apache Spark: supported on dbt Core 1.x only

## Runtime safety guard

Snowplow Unified Digital 1.1.0 adds an `on-run-start` safety guard (`snowplow_unified.check_dbt_v2_support`) that checks your target warehouse and Databricks catalog configuration before dbt modifies any warehouse tables:

- Unsupported warehouses: running dbt Fusion against Redshift, PostgreSQL, or Apache Spark fails fast with a compiler error directing you to dbt Core 1.x
- Legacy Databricks catalogs: running dbt Fusion with an unset profile `catalog`, `hive_metastore`, or `spark_catalog` (including via `snowplow__databricks_catalog` or model-level `+database` overrides) fails fast because Fusion metadata discovery can miss existing incremental manifests on Hive Metastore and rewind checkpoints

This runtime guard lives in `snowplow_unified`, not in `snowplow_utils`. Projects that use `snowplow_utils` 1.2.0 directly on Databricks `hive_metastore` or `spark_catalog` must stay on dbt Core 1.x or migrate to Unity Catalog before adopting dbt Fusion.

## Upgrade from dbt Core 1.x

Upgrading an existing Unified Digital deployment from dbt Core 1.x to dbt Fusion preserves existing derived tables and `snowplow_unified_incremental_manifest` checkpoints. No full refresh is required. Complete these steps to upgrade:

1. Update `snowplow/snowplow_unified` to `1.1.0` (which requires `snowplow/snowplow_utils` `>=1.2.0`) in `packages.yml`, then run `dbt deps`.
2. On Databricks, confirm that `catalog` in `profiles.yml` and `snowplow__databricks_catalog` in `dbt_project.yml` both point to a Unity Catalog name, and that no `+database` override or custom `generate_database_name` macro resolves to `hive_metastore` or `spark_catalog`.
3. Run your normal incremental dbt Fusion command.

For full upgrade instructions, guard error messages, and Databricks Unity Catalog configuration details, see the [Unified Digital migration guide](/docs/modeling-your-data/modeling-your-data-with-dbt/migration-guides/unified/#upgrading-to-110), the [Utils migration guide](/docs/modeling-your-data/modeling-your-data-with-dbt/migration-guides/utils/#upgrading-to-120), and [Unity Catalog support](/docs/modeling-your-data/modeling-your-data-with-dbt/dbt-configuration/#unity-catalog-support).
