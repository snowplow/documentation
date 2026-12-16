---
title: "Publish and manage Signals configuration"
sidebar_position: 60
sidebar_label: "Publish and manage"
description: "How attribute groups, interventions, services, and agentic contexts move from draft to published, how versions work, and what unpublishing and deleting do."
keywords: ["publish attribute groups", "publish interventions", "signals versioning", "unpublish", "signals lifecycle"]
date: "2026-11-06"
content_type: how-to
---

```mdx-code-block
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
```

Signals only acts on configuration that you've published. Until you publish an attribute group, Signals doesn't calculate its attributes, and until you publish an intervention, Signals doesn't check its criteria. This page explains the lifecycle that every Signals resource follows, how the resources depend on each other, and how to publish, version, unpublish, and delete them.

The steps are the same in Snowplow Console and the [Signals Python SDK](/docs/signals/connection/reference/index.md#python-sdk). In Console you use the **Publish**, **Edit**, **Unpublish**, and **Delete** actions on a resource's details page, and **Purge data** in place of **Delete** for attribute groups. With the SDK you call `publish()`, `unpublish()`, and `delete()`.

## Before you begin

Define the resource you want to publish, for example an [attribute group](/docs/signals/attributes/attribute-groups/index.md) or an [intervention](/docs/signals/interventions/index.md). To use the Python SDK, [connect to Signals](/docs/signals/connection/index.md).

Before you publish, check how the lifecycle applies to the resource, and which other resources depend on it.

### Understand the publishing lifecycle

Attribute groups and interventions move through these stages:

1. **Draft**: in Console, a new resource is saved as a draft. You can edit it freely, and Signals ignores it.
2. **Test**: preview the result before it goes live. For attribute groups, [test the attribute definitions](/docs/signals/attributes/attribute-groups/index.md#test-attribute-definitions) against recent events in your warehouse. For interventions, run a [preview](/docs/signals/interventions/index.md#test-the-intervention).
3. **Publish**: send the configuration to your Signals infrastructure. Signals starts calculating attributes, syncing warehouse tables, or checking intervention criteria from this point. Stream attributes only include earlier events if you configured a [backfill](/docs/signals/attributes/attribute-groups/index.md#backfill-attributes).
4. **Update**: editing a published resource creates a new version and leaves the published version unchanged. In Console the version number increments automatically. With the SDK, increment `version` yourself.
5. **Unpublish**: stop one version without losing its definition. Calculated values stay in the Profiles Store, and you can publish the version again later.
6. **Purge data**: for an unpublished attribute group version, delete its stored values from the Profiles Store instead of waiting for them to expire. The version stays, and you can publish it again.
7. **Delete**: permanently remove a version. Deleting an attribute group doesn't remove its values from the Profiles Store: they stay until they expire, so purge its data first. Unpublish an attribute group before you delete it.

### How each resource is published

Not every resource uses the full lifecycle. This table shows the differences.

| Resource | Drafts | Versioned | How it's published |
| --- | --- | --- | --- |
| [Attribute groups](/docs/signals/attributes/attribute-groups/index.md#publish-attribute-groups) | Yes | Yes | **Publish** in Console, or `publish()` |
| [Interventions](/docs/signals/interventions/index.md#publish-and-manage-the-intervention) | Yes | Yes | **Publish** in Console, or `publish()` |
| [Services](/docs/signals/applications/services/index.md) | No | No | Console publishes a service as soon as you create it. With the Python SDK, call `publish()` |
| [Agentic contexts](/docs/signals/agentic-contexts/index.md) | Yes | No | Publishing a draft replaces the single published agentic context with that name |
| [Direct interventions](/docs/signals/interventions/index.md#direct-interventions) | No | No | Sent as soon as you push them with the Python SDK or API |

### Dependencies between resources

Resources refer to each other, so a change to one can affect another:

* A service pins specific attribute group versions. To move an application to a new version of an attribute group, update the service definition. The application code doesn't change.
* Before you unpublish or delete an attribute group version that a service uses, update the service so it no longer refers to that version.
* Signals rejects unpublishing or deleting an attribute group version if a published intervention would lose attributes it uses. Unpublish the intervention first, or publish another attribute group version that has those attributes. See [Troubleshooting](#troubleshooting) for the errors.
* Intervention criteria always use the latest published version of the attribute group that contains each attribute. Publishing a new attribute group version that drops an attribute doesn't break the intervention: Signals keeps using the latest version that still has it.
* If any version of a [predictive attribute](/docs/signals/predictive-attributes/index.md) uses an attribute group version, published or not, you can't delete that attribute group version. You also can't unpublish it while that predictive attribute is published.

### Use Signals with more than one pipeline

Each pipeline has its own Signals deployment. If you run separate pipelines, for example for development and production, each has its own attribute groups, services, and interventions. Signals doesn't copy or migrate configuration between deployments: to use the same configuration in another deployment, define and publish it there. Defining your configuration in code with the [Signals Python SDK](/docs/signals/connection/reference/index.md#python-sdk) lets you publish the same definitions to each deployment.

## Publish, version, unpublish, and delete

These procedures use attribute groups as the example. Interventions follow the same steps: see [Publish and manage the intervention](/docs/signals/interventions/index.md#publish-and-manage-the-intervention) for their specifics.

### Publish a resource

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

Open the draft on its details page and click **Publish**. See [Publish attribute groups](/docs/signals/attributes/attribute-groups/index.md#publish-attribute-groups) for screenshots of the attribute group pages.

</TabItem>
<TabItem value="sdk" label="Python SDK">

Pass the resources to `publish()`. The SDK publishes attribute keys first, then attribute groups, then services and interventions, so you can publish a resource and its dependencies in one call.

```python
# sp_signals: the client from Connect to Signals
sp_signals.publish([my_attribute_group])
```

</TabItem>
</Tabs>

After you publish, confirm that Signals is doing what you expect:

* For a stream attribute group with backfill, the attribute group's details page in Console shows a **Backfill in progress** status bar until the historical values have synced
* [Retrieve the attributes](/docs/signals/applications/retrieve-attributes/index.md) for a known attribute key ID, such as your own `domain_sessionid`, and check the values
* For an intervention, [send a test intervention](/docs/signals/interventions/index.md#send-a-test-intervention) from Console to check that your subscribed application receives and handles it

### Publish a new version

Attribute groups are versioned, which allows you to iterate on definitions without breaking downstream processes. You'll select specific attribute group versions when you define [services](/docs/signals/applications/services/index.md).

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

All attribute groups start as `v1`. If you make changes to the definition, the version is automatically incremented when you edit and republish.

</TabItem>
<TabItem value="sdk" label="Python SDK">

Use `version=1` for the first version. After publishing, if you want to change the definition, increment the version number manually.

</TabItem>
</Tabs>

For warehouse attribute groups, the new version keeps the values of unchanged fields and only backfills the rest. See [Change a published warehouse attribute group](/docs/signals/attributes/warehouse-config/index.md#change-a-published-warehouse-attribute-group).

To move an application to the new version, update the attribute group version in the [service](/docs/signals/applications/services/index.md) it reads from.

### Unpublish a version

Unpublishing is version specific. It stops Signals from calculating attributes for that version, but existing attribute values remain in your Profiles Store until they expire. To remove them sooner, [purge the version's stored data](#purge-an-attribute-group-versions-stored-data). You can republish it later if needed.

For a warehouse attribute group, the values of removed fields might not expire on their own if another published attribute group syncs the same table. Purge them, as described in [Remove a field](/docs/signals/attributes/warehouse-config/index.md#remove-a-field).

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

To unpublish an attribute group version, select the version on the group details page, then click **Unpublish** in the page header.

If the attribute group version is used by a [service](/docs/signals/concepts/index.md#services), you'll need to update the service definition before unpublishing.

If a published [intervention](/docs/signals/concepts/index.md#interventions) uses attributes from the attribute group version, unpublish the intervention first.

</TabItem>
<TabItem value="sdk" label="Python SDK">

Use `unpublish()` to stop active calculation without losing the attribute group definition. You can republish it later if needed.

```python
# sp_signals and my_attribute_group: from Publish attribute groups

# Unpublish
sp_signals.unpublish([my_attribute_group])
```

</TabItem>
</Tabs>

### Purge an attribute group version's stored data

Once you unpublish an attribute group version, nothing reads its values, but they keep using memory and adding to the cost of the Profiles Store until they expire. Purging deletes them straight away, which frees that memory. The version itself stays, and you can publish it again: the purged attributes start empty. Signals keeps the values of attributes that a published version shares with the purged one.

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

Select the unpublished version on the group details page, click the `⋮` button, then choose **Purge data**.

</TabItem>
<TabItem value="sdk" label="Python SDK">

Call `purge_attribute_group_data()` with the attribute group's name and the version to purge.

```python
# sp_signals: the client from Connect to Signals
sp_signals.purge_attribute_group_data(name="my_attribute_group", version=1)
```

</TabItem>
</Tabs>

For what the purge keeps, how to follow it, and its limits, see [Reduce Profiles Store memory](/docs/signals/attributes/reduce-profiles-store-memory/index.md#purge-the-old-versions-stored-data).

### Delete an attribute group version

Deleting an attribute group version permanently removes its definition. Other versions of the attribute group stay. Console doesn't delete attribute groups, so use the Python SDK.

Deleting doesn't remove the version's values from the Profiles Store: they stay until they expire, and the **Storage** tab under **Signals** > **Overview** shows them as deleted attributes until then. To remove them straight away, [purge the version's stored data](#purge-an-attribute-group-versions-stored-data) before you delete it.

Before you delete a version:

* Unpublish it.
* If a [service](/docs/signals/concepts/index.md#services) uses it, update the service definition so it no longer refers to that version.
* If an [intervention](/docs/signals/concepts/index.md#interventions) uses it, unpublish and delete the intervention, or update it so it no longer uses that version.

Then pass the versions to delete to `delete()`:

```python
# sp_signals and my_attribute_group: from Publish attribute groups
sp_signals.delete([my_attribute_group])
```

## Troubleshooting

The Signals API returns these errors when a publish, unpublish, or delete would break another resource. You see them with the Python SDK or the API. In the error strings, names and versions in angle brackets stand for your resources.

* `Cannot update published attribute group`: the attribute group version is already published, and Signals doesn't change a published version. [Publish a new version](#publish-a-new-version) instead.
* `Cannot delete published attribute group`: unpublish the attribute group version with `unpublish()` before you delete it.
* `Cannot delete attribute group used in service`: a service refers to the attribute group version. Update the service so it no longer refers to that version, then delete the attribute group.
* `Attribute group '<name>' version <version> is used by service <service>, can't unpublish`: a published service refers to the attribute group version. Update the service so it no longer refers to that version, then unpublish the attribute group.
* `Cannot delete attribute group used in intervention`: an intervention refers to the attribute group version. Unpublish and delete the intervention, or update it so it no longer refers to that version.
* `Cannot unpublish attribute group '<name>' version '<version>' because it is the only published version and is used by published intervention '<intervention>' version '<version>'.`: unpublish the intervention first, or publish another version of the attribute group that has the attributes the intervention uses.
* `Cannot unpublish attribute group '<name>' version <version> because it is referenced by published intervention '<intervention>' version <version>`: the intervention's payload includes this attribute group version. Unpublish the intervention first, or update its payload to use another version.
* `Cannot delete attribute group used in predictive attribute '<predictive attribute>'`: delete the predictive attribute first. With the Python SDK, pass the predictive attribute and the attribute group to the same `delete()` call: the SDK deletes predictive attributes first.
* `Cannot unpublish attribute group '<name>' version <version> because it is used as input by published predictive attribute '<predictive attribute>'`: unpublish the predictive attribute first.
* `Cannot delete published service`: unpublish the service with `unpublish()` before you delete it.
* `Cannot delete published intervention`: unpublish the intervention with `unpublish()` before you delete it.
* `Cannot delete published attribute key`: unpublish the attribute key before you delete it.
* `Cannot delete attribute key used in attribute group`: delete every attribute group that uses the attribute key, then delete the key.
