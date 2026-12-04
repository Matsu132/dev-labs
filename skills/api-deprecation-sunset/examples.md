# Synthetic notices for a toy label API

## Confirmed sunset

Only `GET /v1/labels` is deprecated effective **2030-01-01 00:00 UTC**. Migrate to `GET /v2/labels`; map the old `title` field to `displayTitle`. The old endpoint is expected to become unavailable after the scheduled sunset **2030-02-01 00:00 UTC**. Neither date applies to other endpoints in this toy API.

```text
Deprecation: @1893456000
Sunset: Fri, 01 Feb 2030 00:00:00 GMT
```

## Unknown sunset

Only `GET /v1/labels` is deprecated effective **2030-01-01 00:00 UTC**. Migrate to `GET /v2/labels`; map `title` to `displayTitle`. The sunset date is **not confirmed**; this does not promise indefinite support.

```text
Deprecation: @1893456000
```

Run `node --test skills/api-deprecation-sunset/notices.test.mjs` from the repository root. The test treats the Markdown as text and does not connect to any endpoint.
