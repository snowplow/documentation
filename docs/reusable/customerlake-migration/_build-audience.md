### Build an audience in CustomerLake and activate it

This step takes one audience from definition to activation, using [Braze](https://www.braze.com) as the example destination. It follows the blueprint [Running Databricks CustomerLake on Snowplow data](https://snowplow.io/resources/blueprint-running-databricks-customerlake-on-snowplow-data), which has screenshots of each CustomerLake screen. The screenshots here come from a demo workspace, so the entity, attribute, and audience names differ from the ones you'll create.

The example audience is lapsed engaged users: known users who had at least three engaged sessions and haven't visited for 30 days. You'll send it to Braze for a win-back campaign. It uses sessions and engagement only, which the parallel run already collects. You don't need custom event properties for it.

1. Give CustomerLake access to the Snowplow tables:
    1. In Databricks, create a catalog and a [SQL warehouse](https://docs.databricks.com/aws/en/compute/sql-warehouse/) for CustomerLake's own data. Your Snowplow tables stay where they are.
    2. Grant CustomerLake access to `snowplow_unified_users` and `snowplow_unified_sessions`. The CustomerLake documentation lists the grants.
    3. Keep the column descriptions in Unity Catalog. CustomerLake uses them to understand the data. The Snowplow dbt packages can write their field descriptions to the modeled tables.

2. Define the customer entity. In CustomerLake, an entity is the thing you market to, such as a customer, and each row in its table is one customer. This is different from a Snowplow [entity](/docs/fundamentals/entities/index.md) attached to an event.
    1. Create a table with one row per `stitched_user_id`. Aggregate `snowplow_unified_users` to that level, because one person can have several anonymous identifiers.
    2. In CustomerLake, define the customer entity on that table, keyed on `stitched_user_id`.
    3. Relate `snowplow_unified_sessions` to the customer entity on `stitched_user_id`.

    ![Databricks CustomerLake, a Users entity with its related tables shown as a diagram and the columns of the users table listed beside it](images/customerlake-entity-tables.png)

    *A customer entity in CustomerLake, with its related tables.*

3. Define attributes. Attributes are what audiences filter on. You can describe an attribute in natural language or write it in SQL. Define these on the sessions table:

    | Attribute | Definition |
    | --- | --- |
    | Engaged sessions | `count(*) where is_engaged` |
    | Last seen | Most recent `end_tstamp` |
    | Days since last visit | `datediff(current_date, end_tstamp)` on the most recent session |

    ![Databricks CustomerLake, a new attribute created from a natural language prompt, with the Genie assistant's explanation, a name and description, and the distribution of values](images/customerlake-attribute.png)

    *An attribute created from a plain-language prompt, with CustomerLake's explanation of what it built and the spread of values.*

4. Build the audience:
    1. Create an audience on the customer entity.
    2. Describe it: "known users with at least three engaged sessions who haven't visited in the last 30 days". You can also add the two filters in the audience builder.
    3. Check the rules that CustomerLake generates before you save. The rules run, not the description.
    4. Check the audience size against a count from SQL.

    ![Databricks CustomerLake, an audience page showing the audience size, its size over time, and the conditions that define it](images/customerlake-audience.png)

    *An audience page: its size, its size over time, and the rules that define it.*

5. Sync the audience to Braze:
    1. In CustomerLake, set up a connection to Braze, and create a new sync.
    2. Choose what the sync updates. **Users** creates and updates Braze user profiles, and needs at least one attribute besides the identifier. **Cohorts** adds and removes members of a Braze cohort without changing profiles, and Braze has to allowlist your account for it. See [Create a Braze sync](https://docs.databricks.com/aws/en/custmrlke/campaign-agents/deliver-data/marketing/braze/create-sync).
    3. Map the customer entity's user ID to the identifier Braze uses for the same user. For a **Users** sync, keep the setting that does nothing when a record leaves the audience. The other setting permanently deletes the user from Braze.
    4. Run the sync, manually or on a schedule. Match the schedule to how often your dbt models refresh. An audience is only as fresh as the tables behind it.

    ![Databricks CustomerLake, the New connector page listing destinations, with Braze among them](images/customerlake-connector-braze.png)

    *Braze in the list of destinations you can sync an audience to.*

    ![Databricks CustomerLake, a completed sync run showing the sync flow from an audience to a destination, all steps completed, and every record synced successfully](images/customerlake-sync-success.png)

    *A completed sync run. This example syncs to Google Ads; check the same summary for your Braze sync.*

The audience arrives in Braze for segmentation. Message content and campaign timing stay in Braze.

To sync to another tool, see the Databricks list of [supported destinations](https://docs.databricks.com/aws/en/custmrlke/campaign-agents/deliver-data/).
