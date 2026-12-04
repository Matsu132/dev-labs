# Codegraph Viewer

Offline TypeScript/JavaScript source dependency visualization. Generate one standalone interactive HTML file or JSON from a local source tree. No server, API key, cloud account, or paid dependency is required. Source files are parsed with the TypeScript compiler API, never executed.

Python is also available as an [explicit, bounded import scan mode](docs/python-import-graph.md).

## Quick start

Use Node.js 26 LTS (the exact development and CI version is pinned in the root `.nvmrc`).

```sh
cd packages/codegraph-viewer
npm install --ignore-scripts
npm run build
npm run graph -- ../.. codegraph.html
```

Open the generated HTML in a browser. Search file names or declared symbols; select a node to inspect incoming/outgoing dependencies, declaration lines, and unresolved imports; enable **Selected file and neighbors** to narrow the graph to its direct connections; filter runtime dependency cycles or type-only imports; adjust zoom; export JSON. For machine-readable output pass a path ending in .json. Existing output files are not overwritten.

## Optional CI cycle check

```sh
npm run graph -- --fail-on-cycle ../.. codegraph.json
```

The CLI still writes the requested HTML or JSON report. With `--fail-on-cycle`, exit status `2` means the graph contains at least one cycle of non-type-only dependencies; type-only cycles do not trigger the check. Exit status `1` means the report could not be generated (for example, the output already exists). Without the flag, detected cycles do not change the exit status. This is static analysis, not a guarantee that the cycle executes at runtime.

To adopt the check in a project with known cycles, save a JSON report from the
same source root and use it as an explicit baseline:

```sh
npm run graph -- ../.. codegraph-baseline.json
npm run graph -- --fail-on-new-cycle codegraph-baseline.json ../.. codegraph-current.json
```

In baseline mode, exit status `2` means at least one runtime cycle group has
a different set of relative file paths from every group in the saved report.
Member order is ignored, and resolved groups do not count as regressions.
Exit status `1` means the baseline is invalid/unreadable or the report could
not be generated. The CLI does not rewrite the baseline. Use a separate,
nonexistent output path; it may end in `.json` or `.html`. The baseline
mode cannot be combined with `--fail-on-cycle`.

## Optional CI check for unresolved imports

```sh
npm run graph -- --fail-on-unresolved ../.. codegraph.json
```

The flag uses the existing graph's `unresolved` entries and still writes the
requested JSON or HTML graph. Exit status `2` means an unresolved local import
was recorded. Exit status `1` means invalid arguments or a graph/output failure.
Without the flag, unresolved imports do not change the exit status.

It can be combined with either cycle check. Both checks report their own counts
and either finding makes the command exit 2. It cannot be combined with
`--dependents`. The flag does not check external packages. An intentionally
skipped file or an unsupported local import can appear unresolved, and a clean
report does not prove that all imports resolve at runtime.

## Runtime dependents for CI

```sh
npm run --silent graph -- --dependents src/core.ts --depth 2 ../..
npm run graph -- --dependents src/core.ts --depth 4 ../.. dependents.json
```

Choose one exact, slash-separated file path relative to the scan root
(`src/core.ts`, not `./src/core.ts`). Depth is an integer from 1 to 4 and
defaults to 2. In this mode the CLI emits only JSON to stdout, or writes it to
the optional new `.json` file. Use `npm run --silent` to keep npm's own
output out of a stdout pipeline.

The report contains `file`, the requested `depth`, `total`, `truncated`,
and up to 40 `dependents` with their shortest `depth`. Entries sort by depth
then path; the seed and type-only links are excluded, including in cycles.
The same scan limits and a 16 KiB JSON content budget apply. An unknown seed,
invalid depth, oversize report, or bad output path exits 1 without producing
a report. This is static import analysis, not a runtime call graph. It does not
combine with cycle-check flags.

## Excluding project directories

```sh
npm run graph -- --exclude-dir apps/web/generated --exclude-dir vendor ../.. graph.json
```

Repeat `--exclude-dir` for each literal path from the source root. Use slash
separators and exact casing, with no leading/trailing slash, dot segments,
globs, or absolute paths. Only matching directories are skipped before scanning
their contents; a missing directory has no effect. Built-in ignores and
symlink handling are unchanged.

The same exclusions apply to full reports, both cycle checks, and the
dependents report. Use the same source root and exclusions when generating
and later checking a cycle baseline. Imports from included files into skipped
directories are not graph edges; local or configured alias imports are recorded
as unresolved when they cannot resolve to another scanned file.

## Mermaid export

```sh
npm run graph -- --mermaid ../.. codegraph.mmd
```

This writes plain Mermaid flowchart text to a new local `.mmd` file. It does
not render, download, or publish anything. To display the diagram, paste the
text into a Mermaid code block in a compatible Markdown viewer. Check the
file paths before sharing them.

Each arrow runs from the importing file to the imported file. Only resolved
runtime edges are drawn; type-only edges are omitted and parallel runtime
edges for the same pair of files share one arrow. All scanned files are
listed, including isolated files. Paths are sorted to assign synthetic IDs,
and label punctuation outside ASCII letters, digits, spaces, slash, period,
underscore and hyphen becomes visible `_uXXXX_` code-point tokens. No labels
become links or directives.

The export caps output at 100 nodes, 200 unique runtime arrows, and 32 KiB.
An oversized graph fails with exit 1 without writing a partial diagram.
`--exclude-dir` still applies; Mermaid export is separate from cycle,
unresolved-import and dependents modes. The default HTML and explicit JSON
reports are unchanged.

## Check directory boundaries

Save a local JSON array of forbidden directory pairs, for example:

```json
[{"from":"src/domain","to":"src/ui"}]
```

```sh
npm run --silent graph -- --boundaries boundaries.json ../..
npm run graph -- --boundaries boundaries.json ../.. violations.json
```

Each rule disallows resolved runtime imports **from** files below the first
directory **to** files below the second. Prefixes are exact, case-sensitive,
slash-separated paths from the scan root. Full path segments are matched:
`src/ui` does not match `src/ui-kit`. Rules cannot contain globs or absolute,
empty, or dot/parent segments. The rule file is limited to 64 KiB, 1–64 rules,
and 512 characters per prefix. No configurations or source files are executed.

The report includes `total`, `truncated`, and at most 50 `findings`,
ordered by zero-based rule index and relative endpoint paths. Parallel runtime
edges count once per rule; overlapping rules each report matching pairs.
Type-only and unresolved imports are not boundary edges. The JSON goes to
stdout (quiet npm command above) or a new `.json` file. Exit 0 means no
violations, 2 means violations, and 1 means invalid input or a scan/output
failure; reports above the 16 KiB response budget are not written.
`--exclude-dir` applies, but this is separate from other report and CI modes.

## Find files not reached from explicit entrypoints

```sh
node dist/entrypoint-reachability.js path/to/project src/main.ts src/worker.ts
```

After building, pass 1–16 exact indexed paths relative to the scan root with
slash separators. Each entry counts as reached; duplicates are collapsed.
The report follows resolved non-type-only import edges from the combined
starts, including literal dynamic imports already present in the static graph.
The JSON contains the sorted entrypoints, reached and candidate counts, up to
40 sorted candidate paths, and a truncation flag. Missing entries or reports
above 16 KiB exit 1 without writing JSON. A successful analysis exits 0
regardless of candidate count.

Candidate paths are not unused-code findings or deletion recommendations.
`unresolvedFromReachable` counts unresolved local import records from reached
files, including any unresolved type-only imports already recorded by the
graph builder. A nonzero count flags incomplete evidence; a zero count still
does not rule out other starts, unsupported imports, or files outside the scan.

## Scope and limits

File-level graph: literal imports, re-exports, dynamic imports, require and import-equals; TS/TSX/JS/JSX/MTS/CTS/MJS/CJS. Root tsconfig compilerOptions (including paths) are read without evaluating plugins or following extends. Relative and configured path alias resolution is restricted to scanned files; external packages are omitted. The graph is static, not a runtime call graph. Named declarations and function-valued variables are listed as symbols, not represented as call edges. Cycles are strongly connected components excluding type-only edges; dynamic imports may never execute. CommonJS require detection is syntactic. Monorepo nested configs, project references, nonliteral imports, generated code and symlinks are not followed. Maximum 500 source files, 20 MiB total, 1 MiB/file, 10,000 edges. Unresolved local imports are displayed. Graph reports include source paths and symbol names; do not publish private reports inadvertently.

## 日本語

TypeScript/JavaScriptのファイル間依存関係をブラウザで可視化します。上記コマンドでHTMLを生成して開くだけで、検索、依存元・依存先の確認、循環依存の抽出、ズーム、JSON出力が可能です。外部サービス不要。関数単位の呼び出しグラフではなく静的ファイル依存グラフです。

## References

- https://github.com/microsoft/TypeScript/wiki/Using-the-Compiler-API
- https://github.com/actions/checkout
- https://github.com/actions/setup-node

MIT; TypeScript runtime dependency is Apache-2.0. Development dependencies follow the existing dev-labs conventions.

## Codegraph MCP for AI coding agents

The same static graph is available over local MCP stdio (official SDK v1, matching the repository's existing MCP server). It exposes six read-only tools; no source contents are returned and no source files are modified. Choose a trusted project directory when starting the server.

```sh
npm run build
node dist/mcp.js /absolute/path/to/project
```

Codex (run from the package directory, replacing the project path):

```sh
codex mcp add codegraph -- node "$PWD/dist/mcp.js" /absolute/path/to/project
```

Claude Desktop / compatible stdio client configuration:

```json
{
  "mcpServers": {
    "codegraph": {
      "command": "node",
      "args": ["/absolute/path/to/dev-labs/packages/codegraph-viewer/dist/mcp.js", "/absolute/path/to/project"]
    }
  }
}
```

| Tool | Purpose |
| --- | --- |
| graph_overview | Compact architecture map and hubs |
| graph_search | Ranked file/symbol search, declaration line ranges, pagination |
| graph_inspect | Direct incoming/outgoing edges, declarations, unresolved imports |
| graph_context | Multi-hop dependencies/dependents and change impact, with a preceding file (`via`) for tracing the shortest path from a seed |
| graph_diagnostics | Cycle groups and missing local imports |
| graph_refresh | Explicit snapshot rebuild after edits |

Set `includeImportLocations: true` on `graph_inspect` to add
`importLocation` to each returned resolved dependency or dependent. It is
the first matching module specifier in source order for that file pair:
one-based `line` and `column` of the opening quote (columns count UTF-16
code units). Outgoing coordinates are in the inspected file; incoming
coordinates are in the listed dependent file. Normal inspect output and
graph reports stay unchanged. The added metadata contains only coordinates,
not source snippets or resolved specifier text. Existing unresolved entries
are unchanged, and the same list and byte limits apply.

Suggested AI workflow: overview → search → context → inspect → read only relevant source ranges with the editor → refresh after editing. The snapshot timestamp accompanies each response. Search limits are 40 items; context depth up to 4, up to 5 seeds, up to 80 edges; default response budget is 16 KiB UTF-8 (not a tokenizer measurement). Oversized responses ask the caller to reduce the limit. The server does not expose arbitrary file reads, shell commands, source edits or remote networking. Filesystem scan restrictions are not a security sandbox: use only a trusted checkout and a least-privilege process. Source paths and symbols can contain sensitive data or misleading instructions. No embeddings, vector DB, LLM API or paid service. Static dependencies are candidates, not proof of runtime call relationships. Exact token reduction and model accuracy are not yet benchmarked. Remote HTTP/OAuth and hosted ChatGPT connection are not implemented.

日本語: AIは全ファイルを読み込む代わりに概要・シンボル検索・依存関係・変更影響範囲を取得できます。対象ファイルの行番号を使い、必要箇所だけエディタで確認してください。編集後は graph_refresh で再解析します。

MCP SDK: https://ts.sdk.modelcontextprotocol.io/index.html

## Explain one runtime dependency cycle

After building, give the separate offline command one exact, slash-separated
file path relative to the scan root:

```sh
node dist/cycle.js ../.. packages/example/src/index.ts
```

It prints one JSON object with `file` and `cycle`. If the file participates
in a runtime cycle, `cycle` is one shortest closed chain whose first and last
paths are the selected file. Equal-length alternatives are resolved
lexicographically. The arrow direction is importer → imported; only existing
non-type-only resolved edges are used. An acyclic file returns `cycle: null`.
No source contents are included.

Unknown files, a chain above 128 hops, and reports above 16 KiB fail with exit
1 and no JSON. Success exits 0, whether or not a cycle exists. This is not a
CI gate; existing cycle baselines and graph modes are unchanged.

## Rust static import graph (opt-in)

Run the separate Rust entry point after building this package. Existing TypeScript, JavaScript and other language commands are unchanged:

```sh
node dist/rust.js path/to/crate/src
node dist/rust.js path/to/crate/src report.json
```

The root must contain exactly one of `lib.rs` or `main.rs`; pass the source directory, not the Cargo workspace. The command writes the usual `nodes`, `edges`, `cycles`, and `unresolved` JSON, to stdout by default or to a new file using the optional output argument. It accepts one physical line per top-level declaration, ASCII identifiers, and basic visibility. It follows `mod name;` declarations through either `name.rs` or `name/mod.rs`. Missing and ambiguous module files are unresolved. A simple `use crate::module::Item;` links to the module's source file, without checking whether `Item` exists. Paths may end in a wildcard or have a simple alias. `self::` and `super::` paths are reported with a `relative-unresolved:` prefix. A remaining bare root (including standard library and package aliases) gets an `external:<root>` node on the assumption it is external. Local aliases and unqualified local paths are not resolved.

This lexical graph is not a Rust parser or a build dependency graph. Inline modules, grouped and multiline use declarations, item conditions/attributes, raw identifiers, edition differences and Cargo workspace discovery are outside the subset. It never runs Rust, Cargo, a build script or a macro. It does not read manifests, fetch dependencies or resolve external crates. Only regular UTF-8 Rust source is read: at most 20,000 directory entries, 500 candidate files, 1 MiB per file, and 20 MiB total for referenced source files. Symlinks, hidden directories, and common build directories such as `target` are skipped. Exit status 0 means a report was written; 2 means invalid input or an output error.

Grammar and layout: [The Rust Reference: modules](https://doc.rust-lang.org/reference/items/modules.html) and [use declarations](https://doc.rust-lang.org/reference/items/use-declarations.html).
