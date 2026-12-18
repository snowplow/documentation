---
title: "Snowplow JavaScript tracker 4.11.0"
description: "The JavaScript tracker can use a domain user ID created by your server, so server-side rendering and the browser share one domain_userid."
date: "2026-12-08"
category:
  - "Release notes"
components:
  - "Trackers"
---
This release adds a `domainUserId` tracker configuration option. With server-side rendering, your server can create the domain user ID on a user's first visit, for example to get the user's experiment variant, and pass it to the tracker. The tracker uses the supplied ID only when no domain user ID is stored yet, so returning users keep their existing ID.

Read more in [Use a domain user ID from your server](/docs/sources/web-trackers/cookies-and-local-storage/server-side-domain-user-id/).

**New features**

* `domainUserId` option to use a domain user ID created by the server ([#1512](https://github.com/snowplow/snowplow-javascript-tracker/pull/1512))
