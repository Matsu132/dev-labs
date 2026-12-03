# MCP Input Fixture Check

An offline checker for synthetic MCP input-request and retry examples. It
lints a restricted normalized form, not live elicitation, wire RPC captures
or complete JSON Schema conformance. Never put credentials, real input,
production traces or payment details in a fixture.

```sh
node bin/check.mjs examples/confirmation.json
node bin/check.mjs examples/prohibited-fields.json
node --test
```

Use Node.js 26 LTS (26.14.0 or later in the 26.x line). No install is needed.

One local JSON file (128 KiB maximum) contains 1–16 ordered `rounds`. Each
round has a unique nonempty string `requestId`, a `schema` and a `retry`
object with its exact `requestId` and an `answers` object. Every round after
the first must set `previousRequestId` to the preceding round's exact ID;
the first must omit it. These IDs are local fixture labels, not protocol or
authentication state or a claim about the underlying wire correlation.

The schema is a flat `{"type":"object","properties":{},"required":[]}`
subset. Declare 1–32 `properties`; each has one `type` of `string`, finite
`number`, safe `integer` or `boolean` and optionally a `title` or
`description`. Include `required` as an array of unique declared names
(use an empty array for all-optional fields). Nested forms and other schema
keywords are deliberately unsupported. Type checking does not coerce values.

The linter flags common labels for password, API key, token and payment
credential fields using field names, titles and descriptions. It skips
answer value checks for flagged fields. This small vocabulary is an aid to
review, not a guarantee that a form is safe. A clean fixture is not a reason
to adopt or transmit any real user inputs.

Output contains only stable codes and zero-based round, field or answer
positions. A field indexes `properties` in JSON object-key order; an answer
indexes supplied answer keys in the same order. No field names, values,
descriptions, request labels or local paths are printed. Exit 0 means no
findings, 1 means findings, and 2 means invalid input.

References: [MCP 2026-07-28 changelog](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/docs/specification/2026-07-28/changelog.mdx) and [MCP elicitation](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/docs/specification/2026-07-28/client/elicitation.mdx).
