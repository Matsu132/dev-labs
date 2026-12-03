---
name: mcp-spec-migration-runbook
description: Plan and verify an offline migration of MCP server fixtures to the 2026-07-28 protocol revision. Use when comparing saved capability inventories, transports, and compatibility fixtures against that dated revision.
---

# MCP 2026-07-28 migration runbook

Use authorized, saved material or synthetic fixtures. Do not start a server, replay traffic, call models or external endpoints, install dependencies, contact third parties, publish, or deploy. Leave runtime changes out of this runbook.

## 1. Inventory and scope

Record the baseline revision, supported transports, saved discovery/capability declarations, exercised methods, and separate legacy and target fixture directories. Include both sides of a feature if paired client fixtures exist. Use the [final dated changelog](https://modelcontextprotocol.io/specification/2026-07-28/changelog) and [release announcement](https://blog.modelcontextprotocol.io/posts/2026-07-28/) as citations; offline, work from an approved saved copy or record the source as unavailable.

For every row below, record **applicable**, **not applicable** with observed evidence, or **unknown** with the missing evidence. Do not use absence of a fixture alone as proof that a feature does not exist. Walk through the [synthetic example](example.md) if starting from scratch.

## 2. Update the target fixture set

| Change | When applicable and what to change | Offline exit check |
| --- | --- | --- |
| Stateless core | Every target-version server: replace handshake-based capability assumptions with discovery fixtures and self-describing requests. Retain the earlier handshake only in a separately labeled legacy fixture, if supported. If tool behavior needs cross-call state, use explicit application-level handles in the model of the fixtures, not protocol sessions. | Target discovery declares versions and capabilities; a normal request fixture contains version/capability metadata and requires no preceding handshake. Target HTTP has no session header or resumability assumption. |
| Multi Round-Trip Requests (MRTR) | A request needs additional input during handling: represent the interim outcome with `input_required` and `inputRequests`, followed by a fixture retry supplying `inputResponses`. Otherwise mark the interactive flow not applicable, but still use `complete` on ordinary target results. | The saved round-trip terminates with `complete` and does not rely on a separate server-initiated `elicitation/create` call. Earlier-version results still belong in their own fixture set. |
| Roots | A tool relies on Roots discovery or change notifications: model explicit authorized file/directory input or server configuration rather than implicit root discovery. | The target fixture uses explicit scope and no legacy Roots method or notification. |
| Sampling and `includeContext` | Sampling or legacy context-scope values appear: inventory the old dependency, remove implicit context sharing, and represent the proposed replacement only with saved mock data. Omit `includeContext` or use `none` in legacy compatibility fixtures as appropriate. | No implicit context transfer appears in target samples; any retained legacy Sampling behavior is documented separately. |
| Logging | Global logging setup or protocol log messages appear: remove the target assumption of `logging/setLevel`. If retaining request-scoped messages, model the request log level in metadata and include a sample without that key that emits no log notification. | Saved logging message cases are tied to the originating request, not the subscriptions stream. |
| Legacy HTTP+SSE | A transport fixture implements the deprecated HTTP+SSE transport: model Streamable HTTP instead, where supported. Do not mistake all SSE response streams for the deprecated transport. | The target HTTP fixture no longer expects the legacy split transport. For supported change notifications check the separate opt-in `subscriptions/listen` contract. |
| Dynamic Client Registration | The paired authorized client fixture covers DCR: inventory it as a deprecated client registration mechanism; model Client ID Metadata Documents in fixtures where supported, with separately labeled fallback cases if still required. | The target documentation does not claim DCR was removed or that all authorization servers support the replacement. |
| Tasks | There is old experimental core Tasks support, or Tasks is intended in scope: label the old core fixtures legacy and model the optional Tasks extension only with explicit extension declarations. | Saved task examples check the extension's polling and client input flows; they do not assume old blocking result or list methods. |
| MCP Apps | A tool exposes an App UI or depends on Apps host support: inventory the optional Apps extension separately from core. Do not describe Apps as formerly required core behavior. | A supporting fixture labels its extension dependency; a plain core fixture does not assume Apps availability. |

Distinguish **removed wire behavior** from **deprecated features** and **optional extensions**. Roots, Sampling, Logging, legacy HTTP+SSE, old Sampling context values, and DCR are deprecations, not a claim of ecosystem-wide removal. Experimental core Tasks moved to an official extension; Apps is an extension, not a migration of a required core feature.

## 3. Re-verify and record

1. Compare saved old and target declarations and confirm every applicable row has evidence and every skipped row has a reason. When using HTTP, review request headers and cache metadata against the dated changelog; avoid claiming a feature is compliant just because it appears in a fixture.
2. Run the repository's documented **offline** catalog-lint entry point on normalized target catalog fixtures, and the deprecated-pattern checker associated with Issue #177 if present and already runnable locally. Review expected legacy-only findings separately. Do not install tooling or fetch missing input just to obtain a pass. Record `not run` with the reason when unavailable.
3. Record revision, fixture identifiers, local command or manual assertion, exit status, remaining exceptions, and unresolved gaps. A static migration review is complete when every applicable row has evidence or an explicit blocker. It is not approval for a live rollout.
