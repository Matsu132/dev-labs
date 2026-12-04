# Agent Control Graph Check

Check the structure of one synthetic saved control graph without running any node or loading a framework. The format is deliberately generic; it is not an importer for framework exports.

```sh
npm test
npm run check -- examples/valid.json
npm run check -- examples/broken.json
```

Provide a regular UTF-8 JSON file with `nodes` (each `id` and `kind`), one `entry` ID, `terminals` (declared terminal IDs), and `edges` (each `from` and `to`). IDs and kinds use 1–128 ASCII letters, digits, periods, underscores or hyphens. Do not include prompts, code, or configuration fields. A conditional edge can declare `branches` as an array of possible target IDs; each must also have an explicit edge from the same source, which may include the declaring edge itself. Branches describe possible targets but do not create edges.

Unreachable nodes are found by walking forward from the known entry. A reverse walk from all known terminals checks whether each nonterminal can reach a terminal. Both walks use the same valid explicit edges; loops are legal when they permit a path to a terminal. If the entry is unknown, the forward check is skipped; the independent terminal-path check still runs. This is structural reachability, not proof of eventual termination or branch feasibility.

Reports use stable codes, zero-based indexes, and portable declared node identifiers only. Unknown target values and arbitrary input fields never appear. Exit 0 means no findings; 1 means structural findings; 2 means invalid JSON, shape, or bounds. Limits: 2 MiB, 4,096 nodes and terminals each, 16,384 edges, 128 branches per edge and 32,768 branches total. No network, execution, file modification or dependencies.
