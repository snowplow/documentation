---
title: "Edge trackers"
sidebar_position: 136
sidebar_label: "Edge trackers"
description: "Track page views at the edge, in your CDN, to capture visits from bots, AI agents, and other clients that don't run JavaScript."
keywords: ["edge tracking", "cdn tracking", "cloudflare worker", "cloudfront access logs", "fastly log streaming", "server-side tracking", "agent tracking"]
date: "2026-04-27"
content_type: sdk
---

You might want to track page views by bots and AI agents to understand how they consume your content. Regular [web tracking](/docs/sources/web-trackers/index.md), however, does not capture these events because many bots and agents don't execute JavaScript.

Edge tracking captures events at the network edge, in the CDN that serves your website, so it includes _all_ requests. You deploy an edge tracker in your CDN.

Edge trackers are part of the [Agent Intelligence](/docs/events/agent-intelligence/index.md) package.

```mermaid
flowchart LR
  agent(Agent) --> cdn(CDN with edge tracker) -->|serve| website(Website content)
  cdn -.->|track request| snowplow(Snowplow)
```

:::note[Edge tracking vs. web tracking]

Edge tracking is complementary to client-side web tracking. While it surfaces traffic invisible to client-side tracking, it has its own blind spots.

For example, for single-page applications (SPAs), client-side tracking will correctly capture multiple page views. At the edge, the same set of page views would correspond to only a single request.

:::

## Supported CDNs

* [Cloudflare](/docs/sources/cdn-trackers/cloudflare/index.md) — track requests using a Cloudflare Worker that sends page view events to Snowplow
* [CloudFront](/docs/sources/cdn-trackers/cloudfront/index.md) — forward CloudFront standard access logs to Snowplow via Amazon Data Firehose
* [Fastly](/docs/sources/cdn-trackers/fastly/index.md) — stream Fastly request logs to Snowplow via an HTTPS logging endpoint
