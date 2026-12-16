To set up Identities:

1. In [Snowplow Console](https://console.snowplowanalytics.com), select **Identities** in the sidebar, then **Configure for** your pipeline. See [Configure and manage Identities](/docs/identities/configuration/index.md).
2. Console opens with five identifiers already filled in. Adjust them using the table, and select **Add identifier** for any others. Read [Choosing identifiers](/docs/identities/configuration/choosing-identifiers/index.md) first, because your choice affects resolution quality and cost.
3. Install the [Identities dbt package](/docs/modeling-your-data/modeling-your-data-with-dbt/dbt-models/dbt-identities-data-model/index.md). It supports Databricks and builds the identity mapping tables.
4. In CustomerLake, key the customer entity on the Snowplow ID in place of `stitched_user_id`.

![Snowplow Console, the Configure identities page with five identifiers filled in, user_id marked as unique, and a time to live of 180 days on each](images/console-identities-configure.png)

*Identities in Console, with the five default identifiers and a 180-day time to live on each.*
