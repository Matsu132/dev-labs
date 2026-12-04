---
name: consumer-contract-testing
description: Write a consumer-driven contract test for an owned component boundary when an API response changes or a consumer depends on only part of a response. Capture required values and types, replay them against a local provider, and distinguish harmless additions from breaking changes using synthetic examples.
---

# Consumer-driven contract testing

Use this for an owned boundary where consumer code depends on provider output. The goal is to test the assumptions the consumer actually makes, not to freeze the provider's entire response. Use generated data and local functions unless the user separately authorizes other environments. Do not connect to a live service or publish contracts as part of this runbook.

## Workflow

1. **Pick one operation and state.** Record the consumer, the provider, the input, and a deterministic provider state. Read the consumer's use of the result to distinguish required fields, fallbacks, and fields it never reads. Treat undocumented needs as open questions, not inferred requirements.
2. **Write consumer behavior and a small contract.** Use a synthetic provider response to test an actual consumer outcome. Record only the requirements that make that outcome possible. Match a type where any value of that type works; match exact values only when the consumer branches on them. Treat missing, null, and empty as different only where the consumer does.
3. **Verify the provider independently.** Reuse the same expectations against the real owned provider function or its locally isolated adapter, with synthetic state and dependencies. Do not verify just the consumer stub or update the expectations to match a new provider response. Include a baseline pass, a missing-required-field failure, and an unused-field addition that passes. If a consumer rejects unknown fields, record that behavior explicitly rather than assuming additions are safe.
4. **Separate the results.** Schema validation answers whether the response conforms to its declared format. A consumer contract answers whether the response supports a particular consumer behavior. Keep these checks separate; a schema may permit absence of a field that a particular consumer needs. This method does not replace transport, end-to-end, or other consumers' tests.
5. **Report evidence.** List the operation and state, consumer output, required fields with reasons, provider verification results, and untested boundaries. For breaking changes, identify the exact expectation and coordinate a compatibility plan with the maintainers before changing it.

See [the local example](example.md) for runnable evidence and a comparison with the declared shape.
