# Synthetic walkthrough

The saved baseline is labeled 2025-11-25. Its declarations show a read-only catalog service on Streamable HTTP with a session handshake. The local feature inventory explicitly says no interactive inputs, Roots, Sampling, global Logging, legacy HTTP+SSE, DCR, Tasks, or Apps. These are statements about this synthetic fixture only.

| Change | Decision | Saved evidence or planned check |
| --- | --- | --- |
| Stateless core | Applicable | Prior fixture depends on initialization and a session header; target discovery and a standalone read request replace them. |
| MRTR | Not applicable to interaction; result typing applies | Inventory explicitly shows no intermediate inputs. Target read result is complete. |
| Roots, Sampling, context scope, Logging | Not applicable | The synthetic inventory excludes each feature. |
| Legacy HTTP+SSE | Not applicable | The fixture uses Streamable HTTP only. |
| DCR | Not applicable | No paired authorization registration flow is in the synthetic profile. |
| Tasks, Apps | Not applicable | Neither feature is declared. |

Sample record: `2026-07-28 / example-read / manual stateless and result-field checklist / expected pass; local catalog lint and #177: not run in this prose example`. No service, endpoint, token, or runnable transport command is included.
