---
title: "Look up Snowplow IDs for known identifiers"
sidebar_label: "Lookup"
sidebar_position: 6
description: "Look up the Snowplow IDs that the Snowplow Identities graph holds for sets of identifiers, without sending events through the pipeline."
keywords: ["identity lookup", "resolve snowplow id", "identity resolution api", "snowplow_id lookup", "identities api"]
date: "2026-12-04"
content_type: how-to
---

Snowplow Identities provides an API to look up the [Snowplow ID](/docs/identities/concepts/index.md#snowplow-ids) that the [identity graph](/docs/identities/concepts/index.md) holds at the time of the request for a set of [identifiers](/docs/identities/concepts/index.md#identifiers). You don't need to send an event through the pipeline to get the answer.

Use lookup to find the Snowplow ID of a user that the pipeline already knows, for example to join records from a system outside Snowplow with your Snowplow data. Don't use it to predict the Snowplow ID of a new user: lookup is read-only, and it returns no entry for identifiers that are new to the graph.

This page shows how to call the lookup API. For the request fields, limits, response rules, and errors, see the [Identities lookup API reference](/docs/identities/lookup/reference/index.md).

:::note[Preview]
The lookup API is in preview. It's available only when it's enabled for your Identities deployment.
:::

:::warning[Don't look up every event]
Lookup reads the same identity graph database as the real-time identity resolution that runs on every event in your pipeline. Sending every event, or a similar volume, through lookup adds load to that database and can slow down event processing in your pipeline. Use lookup for occasional or batched lookups of known users, not as a per-event step.
:::

## Before you begin

You'll need:

- The lookup API enabled for your Identities deployment
- Console machine-to-machine credentials. See [Account management](/docs/account-management/index.md).
- The identifier types that you [configured](/docs/identities/configuration/index.md) for your pipeline

## Steps

To look up Snowplow IDs, get an access token and your Identities API URL, send your identifiers to the lookup API, and match the response entries to your elements.

<Steps>

### Get an access token

Follow the instructions in the [Account management](/docs/account-management/index.md) section to obtain an access token using Console machine-to-machine credentials, then export it:

```bash
export TOKEN=<your-token>
```

The token carries your organization, so requests don't include an organization ID.

### Get your Identities API URL

The lookup API is served by the Identities API, not by your Collector.

| Value | Description | Where to get it | Format |
| --- | --- | --- | --- |
| Identities API URL | The API URL for your Identities deployment | Console > **Identities** > **Overview** | `https://{{123abc}}.identity.snowplowanalytics.com` |

```bash
export IDENTITIES_URL=https://{{123abc}}.identity.snowplowanalytics.com
```

### Send a lookup request

Send a JSON array of elements to `POST /identities/resolve`. Give each element a unique `lookup_id` and the identifiers you want to resolve:

```bash
curl -s -X POST "$IDENTITIES_URL/identities/resolve" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '[
    {
      "lookup_id": "row-1",
      "identifiers": [
        {"type": "user_id", "value": "alice@example.com"},
        {"type": "domain_userid", "value": "5e1d1a43-4d0e-4e0b-9f1a-8c7b6e5d4c3b"}
      ]
    },
    {
      "lookup_id": "row-2",
      "identifiers": [
        {"type": "user_id", "value": "bob@example.com"}
      ]
    }
  ]'
```

Keep each request at or below 250 elements, and pace your requests against the [rate limits](/docs/identities/lookup/reference/index.md#rate-limits). The [element fields](/docs/identities/lookup/reference/index.md#element-fields) and [request limits](/docs/identities/lookup/reference/index.md#request-limits) list every rule.

### Match the response to your elements

The lookup API returns `200 OK` with an entry for each element that resolved, in request order. In this response, only the first element resolved:

```json
[
  {"lookup_id": "row-1", "snowplow_id": "sp_5ntwgrjc3kdm7vhq2bzxf4pyla"}
]
```

Match entries to elements by `lookup_id`, not by position, because the response is usually shorter than the request. Store `snowplow_id` as a string. A `200` response with an entry for an element whose identifiers the pipeline has processed means the lookup works.

:::note[Elements without an entry]
Every entry in the response is a confirmed answer from the identity graph. An element without an entry has no confirmed answer in this response: its identifiers may be new to the graph, they may match [several Snowplow IDs](/docs/identities/lookup/reference/index.md#elements-that-match-several-snowplow-ids) that the lookup API can't choose between, or the read may not have completed. Treat the element as unresolved. To try again, retry with exponential backoff and a maximum number of attempts, then keep the element unresolved rather than retrying until an entry appears.
:::

</Steps>

## Troubleshooting

If a request fails, find its status and `code` in this table:

| Status | `code` | Fix |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` | Send the body as a non-empty JSON array with `Content-Type: application/json`. Fix the elements listed in `details.element_indices`, starting with the `details.field` and `details.reason` of the first one, and give each element a unique `lookup_id`. |
| `401` | `UNAUTHORIZED` | Get a new access token and send it in the `Authorization: Bearer` header. |
| `403` | `FORBIDDEN` | Use machine-to-machine credentials from the organization that owns the Identities deployment. |
| `413` | `VALIDATION_ERROR` | Split the request into requests of at most 250 elements and 256 KB each. |
| `429` | `RATE_LIMIT_EXCEEDED` | Retry with exponential backoff, and pace your requests against the [rate limits](/docs/identities/lookup/reference/index.md#rate-limits). |
