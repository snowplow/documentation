---
title: "Snowtype 0.22.0 and 0.23.0: Kotlin Multiplatform, Kotlin options, and entity parameters by cardinality"
sidebar_label: "Snowtype 0.22.0 and 0.23.0"
description: "Snowtype generates Kotlin for Kotlin Multiplatform projects, sets the Kotlin package and visibility, makes type names more stable, and types event specification entities by their cardinality rules in Kotlin, Swift, Java, and Dart."
keywords: ["snowtype", "kotlin multiplatform", "kotlin", "cardinality", "release notes"]
date: "2026-12-16"
category:
  - "Release notes"
components:
  - "Developer tools"
  - "Event Studio"
---

Snowtype adds Kotlin Multiplatform support and new Kotlin options. It also changes how event specification helpers take entities in Kotlin, Swift, Java, and Dart. Some of these changes need updates to your code, listed in [update your code](#update-your-code).

## Generate Kotlin for Kotlin Multiplatform projects

Snowtype has a new `kotlin-multiplatform` tracker option for the `kotlin` language. The generated file imports no tracker, so it can live in the `commonMain` source set and be shared between platforms. Each event and entity class implements a `SelfDescribingData` interface with `schema` and `payload` properties, and event specification helpers return an `EventWithEntities`. On each platform, you convert these to the event and entity types of that platform's tracker.

```json
{
  "tracker": "kotlin-multiplatform",
  "language": "kotlin",
  "outpath": "./shared/src/commonMain/kotlin/snowtype",
  "package": "com.example.tracking"
}
```

Two new top-level options for Kotlin work with both the Android tracker and Kotlin Multiplatform. The `package` option sets the package the generated file declares, instead of `Snowtype`. With `"internal": true`, every top-level declaration is `internal`, so the generated code is only visible inside its module.

Generated Kotlin also has a constant for every event specification, in the companion object of the event class, for example `AddToCart.AddToCartSpec`. It holds the ID, version, and name of the event specification, and the tracking plan it belongs to. Use it when you can't use the helper function.

See the [Kotlin options](/docs/event-studio/implement-tracking/configuration-reference/#language-specific-options) and the [Kotlin Multiplatform example](/docs/event-studio/implement-tracking/generate-tracking-code/example-event-specs/#kotlin-multiplatform).

## Type entity parameters by cardinality

In Kotlin, Swift, Java, and Dart, event specification helpers now type each entity parameter by its cardinality rule. An entity that appears exactly once is a required value. An entity that appears at most once is an optional value. Any other rule makes the parameter a list, which is optional when the minimum is 0. Entities without a cardinality rule count as zero or more, so they become optional lists.

In Java, optional entities accept `null`, and an extra overload takes only the required entities. In Dart, optional entities are nullable named parameters.

See [entity parameters](/docs/event-studio/implement-tracking/generate-tracking-code/#entity-parameters).

## Make type names more stable

By default, Snowtype names a nested type after its property, such as `Mode`, and qualifies the name only when two schemas collide. Adding a schema to your configuration can then rename types your code already uses.

The new `qualifiedTypeNames` generate option, also available as the `--qualifiedTypeNames` flag, names every nested type after its schema and property path, for example `ScreenLayoutMode`. This is a best-effort approach. Names can still collide, for example when you add a second version of a schema, and Snowtype then renames the existing types. The option is off by default, because turning it on renames existing types.

See [qualified type names](/docs/event-studio/implement-tracking/generate-tracking-code/#qualified-type-names).

## Update your code

These changes can break code that uses the generated helpers and classes:

* Event specification helpers in Kotlin, Swift, Java, and Dart: wrap single values in a list for entities that can appear more than once or have no cardinality rule, and check the order of positional arguments. Parameters come in this order: required values, required lists, optional values, then optional lists. In Swift, only entities that appear exactly once have no argument label. In Dart, the compiler no longer requires an entity that became optional, so check that your calls still pass it.
* Kotlin classes for the Android tracker: properties are `val` instead of `var`. To change a property, create a copy, for example `screen.copy(name = "home")`.
* Kotlin properties that are required and nullable, for example a property with the type `["string", "null"]` in the `required` list of its schema: they no longer default to `null`. Pass them explicitly, with `null` when there's no value. Constructor parameters stay in alphabetical order, so pass the arguments by name.
* Generated TypeScript: types now use type-only imports, so the code compiles with `verbatimModuleSyntax`. The generated code changes, so `snowtype check` fails until you run `snowtype generate` and commit the result.

## Other changes

These changes don't need updates to your code:

* Generated Kotlin for the Android tracker uses 4 spaces of indentation instead of 8. It imports `kotlinx.serialization.json` only when a property needs it, so files without such a property compile without the `kotlinx-serialization-json` dependency.
* Generated Kotlin converts objects and enums at any depth in collections, such as arrays of arrays, nullable arrays, and maps. Arrays with nullable object or enum items compile and keep their `null` items.
* A property named `schema` or `payload` no longer clashes with the members of the generated Kotlin class. The Kotlin property gets the class name in front, for example `shelfSchema`, and the payload keeps the original JSON key.
