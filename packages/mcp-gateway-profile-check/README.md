# MCP gateway profile check
Compare an explicitly saved policy fixture with explicitly saved catalog snapshots. This validator does not load real gateway configuration, evaluate credentials, discover catalogs, invoke tools, or check deployed behavior.

Run with Node.js 26 from this package: `node index.ts profile.json catalog-one.json catalog-two.json`.

Profile:
```json
{"servers":[{"server":"one","default":"deny","allow":["read"],"deny":["archive"]}]}
```

Each separate catalog file contains one server label and its saved `tools/list` tool objects, normalized to this shape:
```json
{"server":"one","tools":[{"name":"read"},{"name":"archive"}]}
```

Server and tool labels are case-sensitive and limited to 1–128 ASCII letters, digits, underscores, hyphens, or periods. Extra catalog metadata is ignored. Use synthetic labels or sanitize names before sharing reports. Tool exposure is modeled only for servers listed in the profile: explicit deny wins, then explicit allow, then the default. The first other exposing server in profile order is reported as evidence, not a count of all exposing servers. This name-only check does not claim identical tools or real-world reachability.

| Code | Meaning |
| --- | --- |
| `allow-tool-missing` | Explicitly allowed name missing from the matched catalog. |
| `allow-deny-contradiction` | An observed tool is denied but also allowed explicitly or by default. |
| `denied-tool-exposed-elsewhere` | Another listed server with a matching catalog exposes the same name. |
| `unknown-profile-server` | The listed server had no saved catalog supplied. |

Inputs are bounded to 256 KiB per regular JSON file, 32 profile servers/catalog files, and 512 entries per tool list. Duplicate server or tool labels within their respective lists are invalid. JSON reports return only fixed finding/error codes and relevant labels; exit 0 for no findings, 1 for drift, 2 for invalid input. Run `node --test` for the offline CLI tests.
