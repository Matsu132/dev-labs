# MCP Accessibility Snapshot Check

Bounded offline checks for one or two saved **synthetic** accessibility
snapshot trees. The documented JSON is not Playwright or Chrome DevTools
output. There is no browser, HTML, screenshot processing, site request,
or element action.

```sh
node bin/check.mjs examples/valid-two-step.json
node bin/check.mjs examples/invalid-two-step.json
node --test
```

Use Node.js 26 LTS (26.14.0 or later within 26.x). No install is needed.
The checker reads one regular UTF-8 JSON fixture up to 256 KiB.

- Set the caller budget `maxNodes` (0–2,048) per step. Each `steps` entry
  has a `nodes` array of root nodes. A node has a lower-case `role` and may
  have a `name` (up to 512 characters), a `ref` and `children` nodes.
- Use only neutral synthetic references: 0–3 lower-case letters followed
  by 1–8 digits, optionally followed by an underscore and 1–8 digits
  (for example `e1` or `1_7`). References must be unique within a step.
- Add `requiredRefs` to a step to check up to 256 distinct intended
  references in that step's tree. For example, an intended previous-step
  reference that disappeared from the second step gives
  `MISSING_REQUIRED_REFERENCE`. The tool does not assume all old references
  survive, or that reusing a reference means it still identifies the same node.
- Buttons, links, textboxes and checkboxes need a nonblank name. The check
  does not judge name quality or full accessibility conformance.
  Traversal has an independent 2,048-node and 64-level safety limit per step.

Output contains only stable codes, neutral reference labels, zero-based
step and pre-order node indexes, or node counts. Accessible names and
arbitrary page text are never printed. Exit 0 means clean, 1 means findings,
and 2 means invalid input or an exceeded hard safety bound.

References: [W3C Accessible Names and Descriptions](https://www.w3.org/WAI/ARIA/apg/practices/names-and-descriptions/) and [Playwright MCP](https://github.com/microsoft/playwright-mcp).
