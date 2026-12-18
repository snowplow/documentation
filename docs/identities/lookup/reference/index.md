---
title: "Identities lookup API reference"
sidebar_label: "Lookup API reference"
sidebar_position: 10
description: "Reference for the Snowplow Identities lookup API: request fields, identifier rules, limits, rate limits, response rules, and errors for POST /identities/resolve."
keywords: ["identity lookup", "resolve snowplow id", "identities api reference", "snowplow_id lookup", "identities resolve endpoint"]
date: "2026-12-04"
content_type: reference
---

This page lists the request fields, limits, response rules, and errors of the Identities lookup API, `POST /identities/resolve`. To call the API step by step, see [Look up Snowplow IDs for known identifiers](/docs/identities/lookup/index.md).

The lookup API is served by the Identities API at your Identities API URL, not by your Collector. Every request needs a Console machine-to-machine access token in the `Authorization: Bearer` header.

## Parameters

The request body is a JSON array of elements. Each element contains its own set of identifiers. Send it with `Content-Type: application/json`. The response body is a JSON array of entries.

### Element fields

<ParamTable>
  <Param name="lookup_id" type="string" required>
    Your correlation key for the element. Must be unique in the request, and at most 128 bytes.
  </Param>
  <Param name="identifiers" type="array" required>
    The identifiers of the element. At least one identifier.
  </Param>
  <Param name="identifiers[].type" type="string" required>
    The identifier type, for example `user_id`. Must not be empty, and must be valid UTF-8 without NUL characters.
  </Param>
  <Param name="identifiers[].value" type="string" required>
    The identifier value. Must not be empty.
  </Param>
</ParamTable>

### Identifier rules

Use the identifier types that you [configured](/docs/identities/configuration/index.md) for your pipeline. The lookup API maps source field names to identifier types with the same rules as the pipeline. A type that your pipeline doesn't map isn't an error. The lookup API keeps it as it is, so it matches only identifiers stored under that exact type, or nothing.

The lookup API discards an identifier before the query if its value is `null`, `unknown`, the null UUID `00000000-0000-0000-0000-000000000000`, or longer than 128 bytes. A discarded identifier isn't an error: the element resolves with its remaining identifiers. An element whose identifiers are all discarded has no entry in the response.

### Response fields

The lookup API returns `200 OK` with a JSON array. Each entry has these fields:

| Field | Type | Description |
| --- | --- | --- |
| `lookup_id` | string | The `lookup_id` of the element that the entry answers |
| `snowplow_id` | string | The Snowplow ID that the identity graph holds for the element at the time of the request. Store it as a string. |

If a matching Snowplow ID has [merged](/docs/identities/concepts/merges/index.md) into an older one, the lookup API returns the merge root. The lookup API answers each element from its own identifiers only. Another element in the same request never changes which Snowplow ID an element gets.

### Elements that match several Snowplow IDs

An element's identifiers can match more than one Snowplow ID that hasn't merged, for example when users share a device. The lookup API chooses between them with the rule that the pipeline uses to merge, but it doesn't merge them:

- If the element and the matching Snowplow IDs have no conflicting values for the [unique identifier](/docs/identities/concepts/unique-identifiers/index.md), the response has the oldest matching Snowplow ID
- If they have conflicting values and the element carries one value for the unique identifier, the response has the oldest matching Snowplow ID that holds that value
- If they have conflicting values and the element carries no value for the unique identifier, or a value that no matching Snowplow ID holds, the element has no entry

The response doesn't say whether an element matched more than one Snowplow ID.

### Response rules

The lookup response follows these rules:

- The response contains an entry only for each element that resolved, in request order
- The response is usually shorter than the request, so match entries to elements by `lookup_id`, not by position
- An empty array `[]` is a valid response: it means no element resolved
- Every entry is a confirmed answer from the identity graph. An element without an entry has no confirmed answer in this response: its identifiers may be new to the graph, they may match [several Snowplow IDs](#elements-that-match-several-snowplow-ids) that the lookup API can't choose between, or the read may not have completed. Treat the element as unresolved.

The lookup API is read-only. It never creates a Snowplow ID, links an identifier, or merges two Snowplow IDs, and it never refreshes the [time to live](/docs/identities/concepts/time-to-live/index.md) of an identifier. It doesn't return the identity graph, the merge history, or the identifiers linked to a Snowplow ID.

### Lookup and pipeline resolution

The pipeline and the lookup API can return different Snowplow IDs for the same identifiers. The pipeline predicts the Snowplow ID that the event will have after it writes to the graph. The lookup API reports the Snowplow ID that the graph holds at the time of the request.

| Case | Pipeline | Lookup |
| --- | --- | --- |
| The identifiers are new to the graph | Creates a Snowplow ID and returns it | Returns no entry |
| The pipeline processed the identifiers a few milliseconds ago | Returns the Snowplow ID | May not see it yet |
| Two events in one batch share an identifier | Resolves them together | Resolves each element alone |

## Example

Request:

```json
[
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
]
```

Response, where only the first element resolved:

```json
[
  {"lookup_id": "row-1", "snowplow_id": "sp_5ntwgrjc3kdm7vhq2bzxf4pyla"}
]
```

## Errors

Every lookup error response has the same JSON shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data",
    "details": {"field": "lookup_id", "reason": "lookup_id is required", "element_indices": [0, 3]},
    "timestamp": "2026-09-16T10:18:06.412Z"
  }
}
```

Validation reports every invalid element in one response. `details.element_indices` lists the index of each invalid element, and `details.field` and `details.reason` describe the failure of the lowest index. `details` never contains identifier types, identifier values, or `lookup_id` values.

| Status | `code` | When |
| --- | --- | --- |
| `200` | | Request succeeded. Elements that didn't resolve have no entry. |
| `400` | `VALIDATION_ERROR` | The content type isn't JSON, the body isn't a JSON array, the array is empty, an element is invalid, or a `lookup_id` is repeated. |
| `401` | `UNAUTHORIZED` | Missing, expired, or invalid token. |
| `403` | `FORBIDDEN` | The token belongs to a different organization. |
| `413` | `VALIDATION_ERROR` | Too many elements, or body too large. |
| `429` | `RATE_LIMIT_EXCEEDED` | Rate limit exceeded. |

A refused request doesn't query the graph. The lookup API doesn't return `5xx` when a read fails: it omits the affected elements instead.

### Request limits

The lookup API refuses a request that exceeds these limits with `413`.

Each lookup request is limited to:

- 250 elements, by default
- 256 KB request body

The lookup API bounds each request to two seconds by default. Elements that resolve before the deadline keep their entries. Elements that don't resolve in time have no entry, and the lookup API still returns `200`.

### Rate limits

The lookup API refuses a request that exceeds the rate limit with `429`. The lookup rate limit counts elements, not requests. One bucket serves all callers of an Identities API instance, so a burst of large requests from one caller can cause requests from other callers to be refused.

| Setting | Default | Description |
| --- | --- | --- |
| Rate | 240,000 elements per minute | The rate at which the bucket refills |
| Burst | 1,000 elements | The size of the bucket |

A refused request doesn't consume from the bucket. The `429` response has no `Retry-After` header, so retry with exponential backoff. One request in flight at a time doesn't keep you within the limit on its own, because a fast response lets the next request start sooner. Pace the elements you send against the rate: at the default rate, start 250-element requests no more often than once every 62.5 milliseconds, or 16 requests per second. Other callers draw from the same bucket, so leave headroom for them.
