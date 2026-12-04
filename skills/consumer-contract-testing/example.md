# Example: report title in a summary card

A summary card requests the toy report `demo` and renders its nonempty `title`. The consumer does not read any other response field. This example deliberately uses a broad, hand-written shape check that allows an omitted title; it is not a schema validator or a Pact implementation.

| Synthetic provider variation | Declared shape | Summary card contract |
| --- | --- | --- |
| Report has a nonempty title | Pass | Pass |
| Report omits title | Pass | Fail |
| Report includes an unused subtitle | Pass | Pass |

The consumer test starts from a hand-written sample response and asserts the rendered text. Separately, provider verification calls a toy provider function with fixed in-memory state. Missing or added fields are modeled as ordinary provider changes, not as changes to the contract. The identifier is a fixed request input; the consumer does not need it echoed in the contract.

From the repository root run `node --test skills/consumer-contract-testing/contract.test.mjs`. It uses only Node built-ins, with no server, broker, socket, or installed dependencies.

The example adapts the consumer-test and provider-verification pattern described in [How Pact works](https://docs.pact.io/getting_started/how_pact_works). It does not check HTTP, published Pact formats, or other consumers.
