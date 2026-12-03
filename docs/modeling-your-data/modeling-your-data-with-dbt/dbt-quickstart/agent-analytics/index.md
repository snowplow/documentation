---
title: "Agent Analytics Quickstart"
sidebar_label: "Agent Analytics"
sidebar_position: 80
description: "Quick start guide for the Snowplow Agent Analytics dbt package to model AI agent traffic and AI-referred human page views."
keywords: ["agent analytics quickstart", "agent analytics setup", "dbt agent analytics installation"]
date: "2026-09-28"
content_type: how-to
---

This guide walks you through setting up the [Snowplow Agent Analytics dbt package](/docs/modeling-your-data/modeling-your-data-with-dbt/dbt-models/dbt-agent-analytics-data-model/index.md).

## Requirements

- dbt 1.10.6 or later, below 2.0.0
- Snowflake, BigQuery, or Databricks
- For Databricks, `dbt-databricks` 1.11 or later and a SQL warehouse or Runtime 12.2 LTS or later
- Events from an [edge tracker](/docs/sources/cdn-trackers/index.md) loaded into your atomic events table, with a dedicated `app_id`
- Client-side page view events from the [JavaScript tracker](/docs/sources/web-trackers/index.md)
- These enrichments enabled on your pipeline:
  - [Bot detection](/docs/pipeline/enrichments/available-enrichments/bot-detection-enrichment/index.md), to separate agent requests from human page views
  - [YAUAA](/docs/pipeline/enrichments/available-enrichments/yauaa-enrichment/index.md), to identify agents by name
  - [Agent classification](/docs/pipeline/enrichments/available-enrichments/agent-classification-enrichment/index.md), to identify each agent's operator and purpose
  - [Referrer parser](/docs/pipeline/enrichments/available-enrichments/referrer-parser-enrichment/index.md), to attribute human page views to AI products
  - [Event fingerprint](/docs/pipeline/enrichments/available-enrichments/event-fingerprint-enrichment/index.md), strongly recommended, to deduplicate edge tracker events

## Installation

Pin version 0.2.0 from [GitHub](https://github.com/snowplow-incubator/dbt-snowplow-agent-analytics/releases/tag/0.2.0) in your `packages.yml`:

```yaml title="packages.yml"
packages:
  - git: "https://github.com/snowplow-incubator/dbt-snowplow-agent-analytics.git"
    revision: "0.2.0"
```

If you installed an earlier revision, follow the [migration guide](/docs/modeling-your-data/modeling-your-data-with-dbt/migration-guides/agent-analytics/index.md) before upgrading.

Then run:

```bash
dbt deps
```

## Configure the package

Configure the required settings in your `dbt_project.yml` and override the defaults that differ for your deployment. See the [configuration reference](/docs/modeling-your-data/modeling-your-data-with-dbt/dbt-configuration/agent-analytics/index.md) for all defaults.

### 1. Configure license acceptance

The package requires the [Snowplow Personal and Academic License](/personal-and-academic-license-1.0/) or a commercial agreement with Snowplow. Set the following variable to confirm that you meet these terms:

```yaml title="dbt_project.yml"
vars:
  snowplow_agent_analytics:
    snowplow__license_accepted: true
```

### 2. Override the dispatch order

To take advantage of the optimized upserts that the Snowplow packages offer, ensure that certain macros are called from `snowplow_utils` before `dbt-core`. Add the following to the top level of your `dbt_project.yml`:

```yaml title="dbt_project.yml"
dispatch:
  - macro_namespace: dbt
    search_order: ['snowplow_utils', 'dbt']
```

### 3. Set the start date

Set `snowplow__start_date` to the date from which you want to begin processing events, and `dbt_start_date` to the earliest event date to include in the daily tables:

```yaml title="dbt_project.yml"
vars:
  snowplow_agent_analytics:
    snowplow__start_date: 'yyyy-mm-dd'
    dbt_start_date: 'yyyy-mm-dd'
```

### 4. Check source data

The package reads from `target.database` by default. If each environment's dbt target already points to the database containing its events, leave `snowplow__database` unset. The source schema defaults to `atomic`. Set only the values you need to override:

```yaml title="dbt_project.yml"
vars:
  snowplow_agent_analytics:
    snowplow__atomic_schema: schema_with_snowplow_events
    snowplow__database: database_with_snowplow_events
```

Use literal database and schema names in `vars:`. A Jinja conditional in the value can reach the source catalog as text and cause `dbt docs generate` to fail. If each environment needs a different source database from its target, pass the database name with `--vars` on each job command that uses the source, including `dbt docs generate`. For example:

```bash
dbt docs generate --select package:snowplow_agent_analytics --vars '{"snowplow__database": "RAW_QA"}'
```

Command-line variables apply to all packages in that invocation. See [dbt project variables](https://docs.getdbt.com/docs/build/project-variables#variable-precedence) for precedence and scope.

The events table must include `load_tstamp`. Use the native entity format produced by your Snowplow loader: Snowflake VARIANT arrays, BigQuery repeated records, or Databricks typed arrays of structs.

### 5. Identify your event sources

Set `cdn_app_ids` to the `app_id` values of your [edge tracker](/docs/sources/cdn-trackers/index.md) events. For [CloudFront](/docs/sources/cdn-trackers/cloudfront/index.md), use `cloudfront`. For [Cloudflare](/docs/sources/cdn-trackers/cloudflare/index.md), use the same `appId` you set in the Worker script. For [Fastly](/docs/sources/cdn-trackers/fastly/index.md), use the `aid` value from the log format.

If your pipeline also receives client-side events from other properties that you don't want to analyze, set `client_app_ids` to the `app_id` values of your website. By default, the package includes client-side page views from every `app_id`.

```yaml title="dbt_project.yml"
vars:
  snowplow_agent_analytics:
    cdn_app_ids: ['my_cdn']
    client_app_ids: ['my_website']
```

### 6. Map operators to referral sources *(optional)*

This step is optional. The package attributes human page views to AI operators using the `operator_referral_sources` seed. The seed maps each operator to the `source` and `medium` values that the referrer parser enrichment assigns to its products, for example `OpenAI` to `ChatGPT` and `chatbot`. Operator names must match the `operator` values from the agent classification enrichment exactly.

The `operators_without_referrals` seed lists operators that run crawlers but have no product that refers human sessions, such as `Common Crawl Foundation`. The `assert_no_orphan_operators` test warns about any AI operator that appears in neither seed.

To replace the default seed contents, disable the package seed and add a seed with the same name and columns to your own project:

```yaml title="dbt_project.yml"
seeds:
  snowplow_agent_analytics:
    operator_referral_sources:
      +enabled: false
```

### 7. Run the package

Load the seeds with `--full-refresh` to recreate their tables with any updated column types, then run the package:

```bash
dbt seed --select snowplow_agent_analytics --full-refresh
dbt run --select snowplow_agent_analytics
```

The package includes data tests that warn about identity or deduplication issues, for example when edge tracker events are missing an event fingerprint. Run them with:

```bash
dbt test --select snowplow_agent_analytics
```

## Enable the semantic view *(optional)*

The semantic view and its conformed dimension tables are available on Snowflake. The `enable_semantic_views` variable has no effect on BigQuery or Databricks.

To build the [Snowflake semantic view](/docs/modeling-your-data/modeling-your-data-with-dbt/dbt-models/dbt-agent-analytics-data-model/index.md#query-with-a-snowflake-semantic-view), add the [`Snowflake-Labs/dbt_semantic_view`](https://github.com/Snowflake-Labs/dbt_semantic_view) package to your `packages.yml`. The Agent Analytics package doesn't install it for you, because the semantic view is disabled by default.

```yaml title="packages.yml"
packages:
  - package: Snowflake-Labs/dbt_semantic_view
    version: [">=1.0.6", "<2.0.0"]
```

Then set `enable_semantic_views` to `true`:

```yaml title="dbt_project.yml"
vars:
  snowplow_agent_analytics:
    enable_semantic_views: true
```

Run `dbt deps` and `dbt run` again. If you enable the semantic view without adding the package, dbt fails when it parses the project.

## Full refresh

By default, running `dbt run --full-refresh` won't drop the incremental manifest, `base_events`, or `int_agent_source_lookup`, as this would reset all incremental processing. To allow a full reset, set `snowplow__allow_refresh` to `true` before running:

```yaml title="dbt_project.yml"
vars:
  snowplow_agent_analytics:
    snowplow__allow_refresh: true
```

On development targets, the manifest is always dropped on full refresh without needing this flag. Development targets are identified by the `snowplow__dev_target_name` variable, which you can set to match your development target name if it's not the default `dev`.

To reprocess a single model from scratch without a full refresh, remove it from the manifest:

```bash
dbt run --select snowplow_agent_analytics --vars '{models_to_remove: [agent_pageviews_daily]}'
```
