---
title: "Snowplow Android tracker 6.6.2"
sidebar_label: "Android tracker 6.6.2"
description: "Android tracker 6.6.2 fixes two causes of duplicate application_install events in apps that use install autotracking."
keywords: ["android tracker", "release notes", "application install", "install autotracking"]
date: "2026-12-16"
category:
  - "Release notes"
components:
  - "Trackers"
---
Version 6.6.2 of the Android tracker fixes two causes of duplicate `application_install` events in apps that use [install autotracking](/docs/sources/mobile-trackers/tracking-events/installation-tracking/).

**Bug fixes**

* Stop tracking the install event again when Android reconnects to the Google Play referrer service. Each of these duplicates could carry an extra `referrer_details` entity ([#753](https://github.com/snowplow/snowplow-android-tracker/pull/753))
* Stop tracking extra install events when an app creates a tracker more than once at startup ([#753](https://github.com/snowplow/snowplow-android-tracker/pull/753))

**Upgrade notes**

Flutter tracker 0.11.3 accepts any 6.6 version of the Android tracker, so Flutter apps can get this fix without upgrading the Flutter tracker. Rebuild your app and check that it uses version 6.6.2 of the Android tracker.

Upgrading doesn't remove duplicate events you've already collected. Users on earlier versions of your app can still send duplicates until they update.
