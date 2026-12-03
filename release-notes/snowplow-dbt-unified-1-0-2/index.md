---
title: "Snowplow dbt Unified 1.0.2 fixes catalog generation on Spark"
description: "Generate dbt documentation for Unified projects that use the dbt-spark adapter."
date: "2026-12-03"
category:
  - "Release notes"
components:
  - "Data models"
---

On Apache Spark, `dbt docs generate` could fail with `Expected only one database in get_catalog`. Unified was passing the atomic schema name as a database when dbt collected source metadata. Version 1.0.2 uses the source schema directly.

To upgrade, set `snowplow/snowplow_unified` to `1.0.2` in `packages.yml`, run `dbt deps`, then rerun `dbt docs generate` against your existing tables. [GitHub release](https://github.com/snowplow/dbt-snowplow-unified/releases/tag/1.0.2)
