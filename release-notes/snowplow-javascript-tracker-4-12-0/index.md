---
title: "Snowplow JavaScript tracker 4.12.0"
sidebar_label: "JavaScript tracker 4.12.0"
description: "JavaScript tracker 4.12.0 exports the MediaType enum from the Snowplow media plugin, so you can import it directly from the package."
keywords: ["javascript tracker", "browser tracker", "release notes", "media tracking", "mediatype"]
date: "2026-12-17"
category:
  - "Release notes"
components:
  - "Trackers"
---
Version 4.12.0 of the JavaScript tracker exports the `MediaType` enum from the [Snowplow media plugin](/docs/sources/web-trackers/tracking-events/media/snowplow/). Use it to set the `mediaType` player property to `MediaType.Audio` or `MediaType.Video`:

```typescript
import { startMediaTracking, MediaType } from "@snowplow/browser-plugin-media";

startMediaTracking({
  id: "my-video",
  player: { mediaType: MediaType.Video },
});
```

## New features

* Export `MediaType` from the `@snowplow/browser-plugin-media` package ([#1515](https://github.com/snowplow/snowplow-javascript-tracker/pull/1515))

## Upgrade notes

The tracked events and entities are unchanged. In earlier versions, `MediaType` isn't available from the package, so importing it fails in TypeScript.
