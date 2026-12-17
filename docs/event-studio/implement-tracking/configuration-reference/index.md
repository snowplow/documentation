---
title: "Configuration reference"
sidebar_label: "Configuration reference"
sidebar_position: 10
description: "Complete reference for all Snowtype configuration file options, including schema sources, output settings, and command behavior."
keywords: ["Snowtype", "configuration", "config file", "options", "reference"]
date: "2026-03-25"
content_type: reference
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import TrackingPlansNomenclature from '@site/docs/reusable/tracking-plans-nomenclature/_index.md';

Snowtype reads its settings from a configuration file in your project root. The file is created when you run [`snowtype init`](/docs/event-studio/implement-tracking/install-snowtype/index.md), and you can edit it directly at any time.

Keep the configuration file in the root of your project, and include it in your version control system.

<TrackingPlansNomenclature />

## Configuration file structure

The configuration file is a JSON, JavaScript, or TypeScript object. You can choose format which to use during initialization. As JSON, it has the following structure:

```json title="snowtype.config.json"
{
    "organizationId": "a654321b-c111-33d3-e321-1f123456789g",
    "tracker": "@snowplow/browser-tracker",
    "language": "typescript",
    "outpath": "./src/snowtype",
    "eventSpecificationIds": [
        "a123456b-c222-11d1-e123-1f123456789g"
    ],
    "dataProductIds": [
        "a123456b-c222-11d1-e123-1f12345678dp"
    ],
    "dataStructures": [
        "iglu:com.myorg/custom_web_page/jsonschema/1-1-0"
    ],
    "igluCentralSchemas": [
        "iglu:com.snowplowanalytics.snowplow/web_page/jsonschema/1-0-0"
    ],
    "repositories": ["../data-structures"],
    "options": {
        "commands": {
            "generate": {
                "instructions": true,
                "validations": true,
                "disallowDevSchemas": true
            },
            "update": {
                "maximumBump": "minor",
                "showOnlyProdUpdates": true
            },
            "patch": {
                "regenerateOnPatch": false
            }
        }
    }
}
```

| Property                | Type       | Description                                                                                                                                                                                      | Required |
| ----------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| `organizationId`        | `string`   | Your Snowplow account organization ID. Used to connect to Console and fetch tracking plans, event specifications, or data structures. Not needed when you generate only from `localDataProducts`. | ✅/❌      |
| `tracker`               | `string`   | The Snowplow tracker to generate code for. This determines the structure of the generated code and which tracker it will work with.                                                              | ✅        |
| `language`              | `string`   | The programming language to generate code in.                                                                                                                                                    | ✅        |
| `outpath`               | `string`   | The output path where Snowtype writes the generated code, relative to the current working directory when running the script.                                                                     | ✅        |
| `dataProductIds`        | `string[]` | An array of [tracking plan](/docs/event-studio/tracking-plans/index.md) IDs to generate code for.                                                                                                | ✅        |
| `eventSpecificationIds` | `string[]` | An array of [event specification](/docs/event-studio/tracking-plans/event-specifications/index.md) IDs to generate code for.                                                                     | ✅        |
| `dataStructures`        | `string[]` | An array of schema URIs for [data structures](/docs/fundamentals/schemas/index.md) published in Console to generate code for.                                                                    | ✅        |
| `igluCentralSchemas`    | `string[]` | An array of schema URIs for [Iglu Central](https://iglucentral.com/) schemas to generate code for.                                                                                               | ❌        |
| `repositories`          | `string[]` | An array of paths to local [Snowplow CLI](/docs/api-reference/snowplow-cli/data-structures/index.md) schema repositories to generate code for.                            | ❌        |
| `localDataProducts`     | `string[]` | An array of paths to local [Snowplow CLI](/docs/api-reference/snowplow-cli/tracking-plans/index.md) tracking plan files or directories to generate code for. When the configuration lists these and no `dataStructures`, `eventSpecificationIds`, or `dataProductIds`, `generate` and `check` don't connect to Console and don't need Console credentials. | ❌        |
| `namespace`             | `string`   | Swift only: a [namespace](#swift-namespace) for the generated code. Snowtype rejects it for other languages.                                                                                     | ❌        |
| `package`               | `string`   | Kotlin only: the [package](#kotlin-package) the generated file declares. Defaults to `Snowtype`. Snowtype rejects it for other languages.                                                       | ❌        |
| `internal`              | `boolean`  | Kotlin only: set to `true` to declare the generated code [`internal`](#kotlin-visibility). Defaults to `false`. Snowtype rejects it for other languages.                                         | ❌        |
| `options`               | `object`   | Additional settings related to Snowtype behavior. See details below.                                                                                                                             | ❌        |

To find your organization ID, go to [Console](https://console.snowplowanalytics.com/settings) > **Settings** > **Manage organization**.

### Local tracking plan fields

Snowtype uses these fields from each event specification in the tracking plan files that `localDataProducts` lists:

- `resourceName`: the event specification ID in the generated code
- `version`: the event specification version in the generated code. Snowtype doesn't look it up in Console, so keep it matching the version in Console with `snowplow-cli dp validate --fix`.
- `event.source` and `entities.tracked`: the data structures to generate code for. Snowtype looks them up only in your `repositories` and `igluCentralSchemas`, never in Console.

### File formats

Most of the examples in this documentation show the configuration file in JSON format, but you can also use JavaScript or TypeScript if you prefer. The filename must start with `snowtype.config` — for example, `snowtype.config.json`, `snowtype.config.js`, or `snowtype.config.ts`.


<Tabs groupId="config" queryString>
  <TabItem value="javascript" label="JavaScript">

```javascript title="snowtype.config.js"
const config = {
    "organizationId": "a654321b-c111-33d3-e321-1f123456789g",
    "tracker": "@snowplow/browser-tracker",
    "language": "typescript",
    "outpath": "./src/snowtype",
    "eventSpecificationIds": [
        "a123456b-c222-11d1-e123-1f123456789g"
    ],
    "dataProductIds": [
        "a123456b-c222-11d1-e123-1f12345678dp"
    ],
    "dataStructures": [
        "iglu:com.myorg/custom_web_page/jsonschema/1-1-0"
    ],
    "igluCentralSchemas": [
        "iglu:com.snowplowanalytics.snowplow/web_page/jsonschema/1-0-0"
    ],
    "repositories": ["../data-structures"],
    "options": {
        "commands": {
            "generate": {
                "instructions": true,
                "validations": true,
                "disallowDevSchemas": true
            },
            "update": {
                "maximumBump": "minor",
                "showOnlyProdUpdates": true
            },
            "patch": {
                "regenerateOnPatch": false
            }
        }
    }
};

module.exports = config;
```

  </TabItem>
  <TabItem value="typescript" label="TypeScript">

```typescript title="snowtype.config.ts"
const config = {
    organizationId: "a654321b-c111-33d3-e321-1f123456789g",
    tracker: "@snowplow/browser-tracker" as const,
    language: "typescript" as const,
    outpath: "./src/snowtype",
    eventSpecificationIds: [
        "a123456b-c222-11d1-e123-1f123456789g"
    ],
    dataProductIds: [
        "a123456b-c222-11d1-e123-1f12345678dp"
    ],
    dataStructures: [
        "iglu:com.myorg/custom_web_page/jsonschema/1-1-0"
    ],
    igluCentralSchemas: [
        "iglu:com.snowplowanalytics.snowplow/web_page/jsonschema/1-0-0"
    ],
    repositories: ["../data-structures"],
    options: {
        commands: {
            generate: {
                instructions: true,
                validations: true,
                disallowDevSchemas: true
            },
            update: {
                maximumBump: "minor",
                showOnlyProdUpdates: true
            },
            patch: {
                regenerateOnPatch: false
            }
        }
    }
};

export default config;
```

  </TabItem>
</Tabs>

## Supported trackers and languages

Set `tracker` and `language` to a valid combination from this table:

| Tracker                                                         | `tracker`                        | `language`                 |
| --------------------------------------------------------------- | -------------------------------- | -------------------------- |
| [Browser](/docs/sources/web-trackers/index.md)                  | `@snowplow/browser-tracker`      | `javascript`, `typescript` |
| [JavaScript](/docs/sources/web-trackers/index.md)               | `@snowplow/javascript-tracker`   | `javascript`               |
| [iOS](/docs/sources/mobile-trackers/index.md)                   | `snowplow-ios-tracker`           | `swift`                    |
| [Android](/docs/sources/mobile-trackers/index.md)               | `snowplow-android-tracker`       | `kotlin`                   |
| Kotlin Multiplatform, without a tracker                         | `kotlin-multiplatform`           | `kotlin`                   |
| [React Native](/docs/sources/react-native-tracker/index.md)     | `@snowplow/react-native-tracker` | `typescript`               |
| [Flutter](/docs/sources/flutter-tracker/index.md)               | `snowplow-flutter-tracker`       | `dart`                     |
| [Node.js](/docs/sources/node-js-tracker/index.md)               | `@snowplow/node-tracker`         | `javascript`, `typescript` |
| [Go](/docs/sources/golang-tracker/index.md)                     | `snowplow-golang-tracker`        | `go`                       |
| [Java](/docs/sources/java-tracker/index.md)                     | `snowplow-java-tracker`          | `java`                     |
| [Google Tag Manager](/docs/sources/google-tag-manager/index.md) | `google-tag-manager`             | `javascript-gtm`           |

<AppliesTo feature="snowtype-kotlin-multiplatform" />

The `kotlin-multiplatform` option generates Kotlin that imports no tracker, so the file can live in the `commonMain` source set of a Kotlin Multiplatform project. Each platform converts the generated classes to the event and entity types of its own tracker, for example the [Android](/docs/sources/mobile-trackers/index.md) or [iOS](/docs/sources/mobile-trackers/index.md) tracker. See the [example code](/docs/event-studio/implement-tracking/generate-tracking-code/example-event-specs/index.md#kotlin-multiplatform) for how to do this.

## Command options

The `options` object configures the behavior of specific Snowtype commands. You can set these in the configuration file so they apply on every run, or override them with CLI flags. See the [commands reference](/docs/event-studio/implement-tracking/command-reference/index.md) for more details on the flags.

:::note[Flag priority]
CLI flags take precedence over values set in the configuration file.
:::

### `generate`

The `generate` options apply when running `snowtype generate`, which creates the initial code based on your configuration and schemas. They also apply when running `snowtype check`, which compares the generated code with what `snowtype generate` writes.

| Option                                | Type      | Default | Description                                                                                                                                                                                          | Equivalent flag                         |
| ------------------------------------- | --------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `instructions`                        | `boolean` | `false` | Generate a [Markdown file](/docs/event-studio/implement-tracking/generate-tracking-code/index.md#markdown-instructions) with implementation instructions for each event specification                | `--instructions`                        |
| `validations`                         | `boolean` | `false` | Include runtime [client-side validation](/docs/event-studio/implement-tracking/client-side-validation/index.md) code in the output                                                                   | `--validations`                         |
| `disallowDevSchemas`                  | `boolean` | `false` | Fail generation if any schema is only deployed to the development environment                                                                                                                        | `--disallowDevSchemas`                  |
| `deprecateOnlyOnProdAvailableUpdates` | `boolean` | `false` | Only show [deprecation warnings](/docs/event-studio/implement-tracking/generate-tracking-code/index.md#deprecation-and-hidden-warnings) for schemas that have a newer version deployed to production | `--deprecateOnlyOnProdAvailableUpdates` |
| `qualifiedTypeNames`                  | `boolean` | `false` | Name every nested type after its schema and property path, so that adding a schema is less likely to rename existing types. See [qualified type names](/docs/event-studio/implement-tracking/generate-tracking-code/index.md#qualified-type-names) | `--qualifiedTypeNames`                  |

```json title="Example"
{
    "options": {
        "commands": {
            "generate": {
                "instructions": true,
                "validations": true,
                "disallowDevSchemas": true
            }
        }
    }
}
```

### `update`

The `update` options apply when running `snowtype update`, which checks for new schema versions and regenerates code if needed.

| Option                | Type                                | Default   | Description                                                                                                                                                              |
| --------------------- | ----------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `regenerateOnUpdate`  | `boolean`                           | `false`   | Automatically regenerate code after accepting updates.                                                                                                                   |
| `maximumBump`         | `"major"` \| `"minor"` \| `"patch"` | `"major"` | The highest [schema version](/docs/fundamentals/schemas/versioning/index.md) bump level to include in update checks. For example, setting this to `"minor"` hides major version updates. |
| `showOnlyProdUpdates` | `boolean`                           | `false`   | Only show updates for data structures that have been deployed to the production environment.                                                                             |

```json title="Example"
{
    "options": {
        "commands": {
            "update": {
                "maximumBump": "minor",
                "showOnlyProdUpdates": true
            }
        }
    }
}
```

### `patch`

The `patch` option applies when running `snowtype patch`, which adds new sources to your configuration file and optionally regenerates code.

| Option              | Type      | Default | Description                                                                   |
| ------------------- | --------- | ------- | ----------------------------------------------------------------------------- |
| `regenerateOnPatch` | `boolean` | `false` | Automatically regenerate code after adding new schemas with `snowtype patch`. |

```json title="Example"
{
    "options": {
        "commands": {
            "patch": {
                "regenerateOnPatch": false
            }
        }
    }
}
```

## Language-specific options

Some top-level options apply to one language only. Snowtype rejects the configuration if you set one of them for another language.

### Swift namespace

The `namespace` option applies only when generating Swift code. It adds a prefix to all generated classes, which helps avoid naming conflicts in your project.

For example, setting `namespace` to `"Snowtype"`:

```json title="snowtype.config.json"
{
    "tracker": "snowplow-ios-tracker",
    "language": "swift",
    "outpath": "./Sources/Tracking",
    "namespace": "Snowtype"
}
```

This results in classes accessed with the `Snowtype` prefix:

```swift
let data = Snowtype.AccountConfirmed(
    companyCountry: "US",
    companyName: "Acme Corp"
)
```

Setting a `namespace` when generating code for a non-Swift tracker will trigger an error.

### Kotlin package

<AppliesTo feature="snowtype-kotlin-package-and-visibility" />

The `package` option sets the package that the generated Kotlin file declares. Without it, the package is `Snowtype`. It applies to both the `snowplow-android-tracker` and `kotlin-multiplatform` targets.

The value must be Kotlin identifiers separated by dots. Hard keywords such as `object` or `in` aren't allowed as identifiers.

```json title="snowtype.config.json"
{
    "tracker": "snowplow-android-tracker",
    "language": "kotlin",
    "outpath": "./app/src/main/java/com/example/tracking",
    "package": "com.example.tracking"
}
```

The generated file then starts with:

```kotlin
package com.example.tracking
```

### Kotlin visibility

<AppliesTo feature="snowtype-kotlin-package-and-visibility" />

Set `internal` to `true` to declare every top-level declaration in the generated Kotlin file `internal`, including classes, enums, and event specification helpers. The generated code is then only visible inside the module it's generated into. Without the option, the declarations are public. It applies to both the `snowplow-android-tracker` and `kotlin-multiplatform` targets.

```json title="snowtype.config.json"
{
    "tracker": "snowplow-android-tracker",
    "language": "kotlin",
    "outpath": "./app/src/main/java/snowtype",
    "internal": true
}
```

```kotlin
internal data class Login(
    // ...
)

internal fun Login.toUserLogInSpec(
    entityUserAuthentication: UserAuthentication,
    entityUser: User? = null
) : SelfDescribing {
    // ...
}
```

## Full configuration type

For TypeScript users, this is the complete type definition for the configuration file:

```typescript
type SnowtypeConfig = {
    tracker:
        | "@snowplow/browser-tracker"
        | "@snowplow/javascript-tracker"
        | "@snowplow/node-tracker"
        | "@snowplow/react-native-tracker"
        | "snowplow-android-tracker"
        | "kotlin-multiplatform"
        | "snowplow-ios-tracker"
        | "snowplow-golang-tracker"
        | "snowplow-flutter-tracker"
        | "snowplow-java-tracker"
        | "google-tag-manager";
    language:
        | "typescript"
        | "javascript"
        | "javascript-gtm"
        | "kotlin"
        | "swift"
        | "go"
        | "dart"
        | "java";
    outpath: string;
    organizationId?: string;
    eventSpecificationIds?: string[];
    dataProductIds?: string[];
    dataStructures?: string[];
    igluCentralSchemas?: string[];
    repositories?: string[];
    localDataProducts?: string[];
    namespace?: string;
    package?: string;
    internal?: boolean;
    options?: {
        commands: {
            generate?: {
                instructions?: boolean;
                validations?: boolean;
                disallowDevSchemas?: boolean;
                deprecateOnlyOnProdAvailableUpdates?: boolean;
                qualifiedTypeNames?: boolean;
            };
            update?: {
                regenerateOnUpdate?: boolean;
                maximumBump?: "major" | "minor" | "patch";
                showOnlyProdUpdates?: boolean;
            };
            patch?: {
                regenerateOnPatch?: boolean;
            };
        };
    };
};
```
