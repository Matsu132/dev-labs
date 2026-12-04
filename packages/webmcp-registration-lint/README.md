# WebMCP Registration Lint

Check one synthetic, saved export of imperative WebMCP registrations from a single Document. This is not browser automation or a browser test. The rule set was checked on **2026-12-03** against the [WebMCP Draft Community Group Report of 2 December 2026](https://webmachinelearning.github.io/webmcp/) and [Chrome's WebMCP API updates](https://developer.chrome.com/docs/ai/webmcp/updates). The proposal and browser support can change independently.

From this directory on Node.js 26 LTS:

```sh
npm test
npm run check -- examples/valid.json
npm run check -- examples/invalid.json
```

Supply one regular UTF-8 JSON file up to 1 MiB with `origin` (a canonical HTTP(S) origin supplied by the caller) and a `tools` array of up to 256 descriptors for that Document. Keep registrations from different documents separate even at the same origin. The saved descriptor fields are `name`, `title`, `description`, `inputSchema`, `outputSchema`, and `annotations`. Do not serialize `execute`, which is a live callback, or browser discovery metadata.

Names must contain 1–128 ASCII letters, digits, underscores, hyphens, or periods. Exact duplicate names in the array, missing or blank descriptions, unsupported descriptor fields, and invalid minimal input-schema shape are findings. The input schema is optional; if present it must be a JSON object, its top-level `type` must be `"object"` when set, and its `properties` must be an object when set. This minimal check does not resolve references, validate nested schemas or outputs, check browser permissions, or run any tools.

Reports emit codes, zero-based indexes, and only valid portable names. Origins, descriptions, unknown field names, inputs, and paths are never emitted. Exit 0 means no findings, 1 means registration findings, and 2 means malformed or out-of-bounds export. No file is changed, no page is contacted, and there are no dependencies.
