---
title: "Define formula attributes"
sidebar_position: 15
sidebar_label: "Formula attributes"
description: "Calculate a value from other attributes in the same attribute group each time the group is read, such as a ratio, a difference, or a true/false check. Formula attributes aren't stored."
keywords: ["formula attributes", "derived attributes", "calculated attributes", "ratios", "attribute groups", "python sdk formula attributes"]
date: "2026-12-04"
content_type: how-to
---

```mdx-code-block
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
```

A formula attribute calculates a value from other attributes in the same [attribute group](/docs/signals/concepts/index.md#attribute-groups). Signals works out the formula attribute each time the group is read, from the values the other attributes have at that moment. Formula attributes aren't stored.

Use a formula attribute when the value you need is a combination of attributes you already calculate. For example:

* A ratio: `purchases / page_views`
* A difference that can't go below zero: `MAX(carts_created - purchases, 0)`
* A true/false check: `carts_abandoned > 0 AND purchases = 0`
* A comparison with a text value: `plan = 'gold'`

Your application [retrieves formula attributes](/docs/signals/applications/retrieve-attributes/index.md) in the same way as any other attribute, from the attribute group or from a service. The [formula attributes reference](/docs/signals/attributes/formula-attributes/reference/index.md) lists what a formula can contain and how it handles missing values.

## Before you begin

To add a formula attribute, you'll need:

* A stream or warehouse [attribute group](/docs/signals/attributes/attribute-groups/index.md) with the attributes or fields the formula uses
* To use the Python SDK, a version of the `snowplow-signals` package that includes `FormulaAttribute`

{/* TODO: once the Python SDK release with FormulaAttribute is out, say "`snowplow-signals` version X or later" here. */}

## Steps

Formula attributes are saved, versioned, and published with the rest of the attribute group.

<Steps>

### Add the formula attribute

Give the formula attribute a name, a formula, and optionally a fallback value and a description. The name must be unique among the group's attributes, fields, and formula attributes, and can contain letters, numbers, and underscores. The fallback value is returned when the formula can't produce a result, for example when it divides by zero.

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

Open the attribute group, go to the **Formula attributes** section, and click **Add formula attribute**. Fill in the **Name**, **Formula**, **Fallback value (optional)**, and **Description (optional)** fields.

Console checks the formula as you type. It underlines any part of the formula it can't read, and shows the type of the result: **Whole number**, **Decimal**, or **True/false**. Click **Formula help** to see examples of each kind of formula.

</TabItem>
<TabItem value="sdk" label="Python SDK">

Pass a list of `FormulaAttribute` objects as the `formula_attributes` argument of the attribute group:

```python
from snowplow_signals import FormulaAttribute, StreamAttributeGroup, domain_userid

my_attribute_group = StreamAttributeGroup(
    name="cart_behavior",
    version=1,
    attribute_key=domain_userid,
    owner="user@company.com",
    attributes=[
        # Previously defined attributes
        carts_created,
        purchases,
    ],
    formula_attributes=[
        FormulaAttribute(
            name="cart_abandonment_rate",
            expression="(carts_created - purchases) / carts_created",
            default_value=0,
            description="Share of carts that didn't end in a purchase",
        ),
    ],
)
```

The [formula attributes reference](/docs/signals/attributes/formula-attributes/reference/index.md#formula-attribute-fields) lists the arguments of `FormulaAttribute`.

</TabItem>
</Tabs>

### Publish the attribute group

Publish the attribute group as usual. See [Publish attribute groups](/docs/signals/attributes/attribute-groups/index.md#publish-attribute-groups). Signals checks every formula when you publish, and rejects the group with an error for each formula it can't use.

{/* TODO: once the Python SDK release with FormulaAttribute is out, replace "Versions of the Python SDK without FormulaAttribute" with "Python SDK versions before X". */}

:::warning[Publishing replaces formula attributes]
Publishing an attribute group replaces all its formula attributes with the ones you send. If you publish a group from the Python SDK without `formula_attributes`, the group loses any formula attributes added in Console. Versions of the Python SDK without `FormulaAttribute` always publish groups without them.
:::

### Check the formula attribute's value

[Retrieve the attribute group's attributes](/docs/signals/applications/retrieve-attributes/index.md) for a user you know has values for the formula's attributes. The response includes the formula attribute under its name, next to the group's other attributes.

</Steps>
