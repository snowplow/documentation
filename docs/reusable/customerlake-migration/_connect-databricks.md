### Connect Snowplow to Databricks

Add Databricks as the destination for your Snowplow pipeline:

1. In [Snowplow Console](https://console.snowplowanalytics.com), go to **Destinations** > **Warehouses and lakes** and select **Add destination**.
2. Select **Databricks (Streaming Loader)**, then **Next**. The Streaming Loader is available for pipelines on AWS, Azure, and GCP.
3. Fill in the **Destination details** and **Connection details** pages. Console shows the steps to create the storage location, volume, and service principal in Databricks. See [Databricks destination](/docs/destinations/warehouses-lakes/databricks/index.md).
4. Turn on [loading of failed events](/docs/monitoring/exploring-failed-events/index.md) into a separate table. You'll use it when you reconcile the data.

![Snowplow Console, the Add destination page with Databricks (Streaming Loader) selected](images/console-add-destination-databricks.png)

*Choose Databricks (Streaming Loader) on the Add destination page.*

Snowplow loads all events into a single `events` table in the Unity Catalog schema you choose.
