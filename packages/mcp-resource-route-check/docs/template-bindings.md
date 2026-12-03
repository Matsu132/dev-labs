# Check literal template bindings

After building, run:

```sh
npm run check -- examples/template-bindings.json
```

In a normal route fixture, opt in per sample by adding `bindings` to an object that already specifies `uri` and exactly one `expectedRoute` index. The object maps all and only that template's named variables to literal segment strings. For example, the bundled template has `{team}` and `{note}` as whole segments; the checker compares those bindings, along with the fixed scheme, authority and segments, to the saved URI exactly. Bindings have at most 128 entries, each at most 2,048 characters, and use the existing ASCII unreserved segment syntax. Dot segments, percent encoding, expressions inside literal segments, and URI normalization are unsupported. Send no resource requests.

Invalid binding shape or values, extra keys, missing keys and differing URIs report `INVALID_TEMPLATE_BINDINGS`, `UNKNOWN_TEMPLATE_BINDINGS`, `MISSING_TEMPLATE_BINDINGS` and `TEMPLATE_BINDING_URI_MISMATCH` respectively (exit 1). Findings contain the sample index and `expectedRoute` only, not URI strings or values. A failed binding assertion cannot satisfy coverage. A binding assertion is not a shortcut for route resolution: matching bindings must still pass the existing ambiguity and static-precedence checks. Samples without bindings are unchanged.
