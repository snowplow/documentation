---
title: "Use Signals attributes and interventions in your app"
sidebar_label: "Signals"
sidebar_position: 75
description: "Configure the iOS and Android trackers to read public Signals services and receive Signals interventions for the current app user and session."
keywords: ["signals", "mobile signals", "interventions", "service attributes", "personalization", "SignalsConfiguration"]
date: "2026-11-08"
content_type: how-to
---

```mdx-code-block
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
```

The iOS and Android trackers can connect your app to [Signals](/docs/signals/index.md), so that it can react to the user's behavior in real time. Once configured, the tracker's Signals controller lets you:
* Read the attributes of a [public service](/docs/signals/applications/retrieve-attributes/index.md#retrieve-from-a-website-or-mobile-app) for the current user or session
* [Subscribe to interventions](/docs/signals/applications/subscribe/index.md#subscribe-with-the-mobile-trackers) for the current user and session, and handle them in your app

The app's user and session are identified by the `userId` and `sessionId` from the [session entity](/docs/sources/mobile-trackers/tracking-events/session-tracking/index.md). In Signals, these correspond to the built-in `client_session_user_id` and `client_session_session_id` [attribute keys](/docs/signals/attributes/attribute-keys/index.md). Define your attribute groups, services, and interventions with these keys to use them from your app. The tracker subscribes to interventions with these identifiers automatically. To read attributes, pass the attribute key and the identifier from `tracker.session`.

:::note[Tracker versions]
Signals support is available from version 6.5.0 of the iOS tracker and version 6.6.1 of the Android tracker.
:::

## Configure the tracker

Pass a `SignalsConfiguration` with your Signals API URL when creating the tracker. You'll find the URL on the **Signals** > **Overview** page in Console. The app doesn't need an API key.

<Tabs groupId="platform" queryString>
  <TabItem value="ios" label="iOS" default>

```swift
let signalsConfig = SignalsConfiguration(endpoint: "https://000000000000.signals.snowplowanalytics.com")
    .timeout(5) // seconds, for attribute reads

let tracker = Snowplow.createTracker(
    namespace: "appTracker",
    network: NetworkConfiguration(endpoint: "https://collector.example.com"),
    configurations: [signalsConfig]
)
```

  </TabItem>
  <TabItem value="android" label="Android (Kotlin)">

```kotlin
val signalsConfig = SignalsConfiguration("https://000000000000.signals.snowplowanalytics.com")
    .timeout(TimeMeasure(5, TimeUnit.SECONDS))

val tracker = Snowplow.createTracker(
    applicationContext,
    "appTracker",
    NetworkConfiguration("https://collector.example.com"),
    signalsConfig
)
```

  </TabItem>
  <TabItem value="android-java" label="Android (Java)">

```java
SignalsConfiguration signalsConfig = new SignalsConfiguration("https://000000000000.signals.snowplowanalytics.com")
    .timeout(new TimeMeasure(5, TimeUnit.SECONDS));

TrackerController tracker = Snowplow.createTracker(
    applicationContext,
    "appTracker",
    new NetworkConfiguration("https://collector.example.com"),
    signalsConfig
);
```

  </TabItem>
</Tabs>

The `timeout` is optional and defaults to five seconds. If you omit the URL scheme, the tracker uses `https://`.

Access the Signals controller with `tracker.signals`, or `tracker.getSignals()` in Java. Without a `SignalsConfiguration`, its methods log a message and don't send any requests.

## Requirements for interventions

The tracker subscribes to interventions using the session identifiers. It doesn't subscribe when:
* Session tracking is disabled
* The tracker hasn't tracked an event in the current session yet
* User anonymization is on

Requests go straight from the app to Signals, without cookies or caching.

## Reach users when the app is in the background

The tracker's intervention subscription closes when the app moves to the background, and reopens when it returns to the foreground. Signals doesn't keep interventions for a closed subscription or send them again when it reopens, so the tracker never receives an intervention that triggers while the app is in the background.

To act on those interventions, [forward them](/docs/signals/applications/forward-interventions/index.md) to a webhook you own, and send a push notification from there:

1. When the app registers for push notifications, store its push token in your back end against `tracker.session.userId`. This is the value of the `client_session_user_id` attribute key, and it only changes if the app is reinstalled.
2. Target the intervention at the `client_session_user_id` attribute key, and request a webhook destination as described in [Forward interventions](/docs/signals/applications/forward-interventions/index.md).
3. In the webhook, filter interventions by `name` and by `attributeKey.name` set to `client_session_user_id`, look up the push token for `attributeKey.id`, and send the notification through your push provider, such as Apple Push Notification service or Firebase Cloud Messaging.

Sending push notifications from forwarded interventions requires [user anonymization](/docs/sources/mobile-trackers/anonymous-tracking/index.md) to be off. When anonymization is on, events carry a placeholder `userId` instead of the real one.

Forwarding sends every triggered intervention, including those the app also receives while it's open. To avoid acting on the same intervention twice, decide which interventions each path handles, for example by their `name`.

Snowplow retries a webhook request after a timeout or a `5xx` response, so the webhook can receive an intervention it already handled. Record the `intervention_id` of each notification you send, and skip a request whose `intervention_id` you've already recorded. See [Forward interventions reference](/docs/signals/applications/forward-interventions/reference/index.md) for how Snowplow handles each response.

:::note[Public preview]
Intervention forwarding is in public preview. Snowplow deploys it for you after you request it.
:::

## Use Signals in your app

To read attributes, see [Retrieve from a website or mobile app](/docs/signals/applications/retrieve-attributes/index.md#read-the-service). The service must have the `public` access mode.

To receive interventions, see [Subscribe with the mobile trackers](/docs/signals/applications/subscribe/index.md#subscribe-with-the-mobile-trackers).
