# Codegraph runtime component graph

Review dependencies between strongly connected components without expanding each
individual runtime cycle. Build Codegraph Viewer, save an ordinary JSON report
from its TypeScript/JavaScript scan, and pass that report to the standalone CLI:

```sh
node dist/component-graph.js path/to/codegraph.json
```

The command reads only that JSON, never any source files named in it. It
recomputes strongly connected components from resolved edges with
`typeOnly: false`; cached cycle declarations and unresolved-import metadata are
not used. An isolated file is a singleton component. Multi-file cycles and
runtime self-imports have `cyclic: true`.

The output lists `components` (an integer ID, sorted member paths, and the
cycle marker), deduplicated `edges` between different components, and
`topologicalOrder` (every component ID once). Edges point **from importer to
dependency**, so in this order each importing component comes before the
component it imports. IDs are assigned in lexical order of the first member
and ties in the traversal favor the lowest available ID. IDs are local to
the report; they are not stable across changes to the member sets.

The CLI accepts a regular UTF-8 Codegraph JSON file of at most 8 MiB, 500
nodes and 10,000 edges. It exits 1 without writing a partial result on invalid
input or if the serialized response exceeds 16 KiB. A successful report exits
0. No network, stored source execution, or rendering is involved. This shows
structure in a saved snapshot, not which dependencies actually execute.
