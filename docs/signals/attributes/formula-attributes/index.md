---
title: "Define formula attributes"
sidebar_position: 35
sidebar_label: "Formula attributes"
description: "Calculate a value from other attributes in the same attribute group each time the group is read, such as a ratio, a difference, or a true/false check."
keywords: ["formula attributes", "derived attributes", "calculated attributes", "ratios", "attribute groups", "python sdk formula attributes"]
date: "2026-12-04"
content_type: how-to
---

```mdx-code-block
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
```

A formula attribute calculates a value from other attributes in the same [attribute group](/docs/signals/concepts/index.md#attribute-groups). Signals works out the formula attribute each time the group is read, from the values the other attributes have at that moment.

Use a formula attribute when the value you need is a combination of attributes you already calculate. For example:

* A ratio: `purchases / page_views`
* A difference with a minimum of zero: `MAX(carts_created - purchases, 0)`
* A true/false check: `carts_abandoned > 0 AND purchases = 0`
* A comparison with a text value: `plan = 'gold'`

Your application [retrieves formula attributes](/docs/signals/applications/retrieve-attributes/index.md) in the same way as any other attribute, from the attribute group or from a service. The [formula attributes reference](/docs/signals/attributes/formula-attributes/reference/index.md) lists what a formula can contain and how it handles missing values.

## Before you begin

To add a formula attribute, you'll need:

* A stream or warehouse [attribute group](/docs/signals/attributes/attribute-groups/index.md) with the attributes or fields the formula uses
* To use the Python SDK, a version of the `snowplow-signals` package that includes `FormulaAttribute`

{/* TODO: once the Python SDK release with FormulaAttribute is out, say "`snowplow-signals` version X or later" here. */}

## Add and publish formula attributes

Follow these steps in Console or with the Python SDK.

<Steps>

### Add formula attributes to the attribute group

<Tabs groupId="signals-impl" queryString>
<TabItem value="console" label="Console" default>

Open the attribute group, go to **Formula attributes**, and click **Add formula attribute**. Enter a **Name** and a **Formula**, and optionally a **Fallback value** and a **Description**. Console checks the formula as you type and shows its result type.

![Formula attributes section of an attribute group, with a cart abandonment rate formula and a Decimal result type](../../images/formula-attributes-console.png)

Click **Formula help** for examples of each kind of formula.

</TabItem>
<TabItem value="sdk" label="Python SDK">

Add `FormulaAttribute` objects to the group's `formula_attributes`:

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

</TabItem>
</Tabs>

The fallback value is returned when the formula has no result, for example when it divides by zero or when none of the formula's attributes has a value for the user. The [reference](/docs/signals/attributes/formula-attributes/reference/index.md) lists every field and what a formula can contain.

### Publish the attribute group

[Publish the attribute group](/docs/signals/attributes/attribute-groups/index.md#publish-attribute-groups) as usual. Its formula attributes are versioned and published with it.

{/* TODO: once the Python SDK release with FormulaAttribute is out, replace "Versions of the Python SDK without FormulaAttribute" with "Python SDK versions before X". */}

:::warning[Publishing from the Python SDK replaces formula attributes]
Publishing an attribute group replaces all its formula attributes with the ones you send. If you publish a group from the Python SDK without `formula_attributes`, the group loses any formula attributes added in Console. Versions of the Python SDK without `FormulaAttribute` always publish groups without them.
:::

### Check the value

[Retrieve the group's attributes](/docs/signals/applications/retrieve-attributes/index.md) for a user with values for the formula's attributes. The formula attribute appears under its name: for a user with `carts_created` of `4` and `purchases` of `1`, `cart_abandonment_rate` is `0.75`.

</Steps>
