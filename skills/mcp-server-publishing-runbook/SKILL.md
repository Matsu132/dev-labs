---
name: mcp-server-publishing-runbook
description: Prepare and check MCP Registry publishing metadata offline. Use when drafting server.json, pinning release versions, verifying README host examples, or handing a release checklist to a human maintainer.
---

# MCP server publishing runbook

Prepare and verify local files only. Do not publish or install any artifact, log
in, request or handle credentials, fetch package contents, or connect to a server.
The optional publishing checklist below is for a namespace-owning human only.
A passing local check does not establish ownership, availability, or acceptance.

## 1. Validate the Registry manifest

Author `server.json` using the
[official server.json reference](https://github.com/modelcontextprotocol/registry/blob/main/docs/reference/server-json/generic-server-json.md)
and the schema revision recommended by the
[Registry quickstart](https://github.com/modelcontextprotocol/registry/blob/main/docs/modelcontextprotocol-io/quickstart.mdx).
Choose an owned reverse-DNS namespace with a server name after the slash.
Use a short description of 1 to 100 characters and an exact server version.
Declare each package's registry type, identifier, exact artifact version and
transport, or document a remote transport and URL under `remotes`. A remote-only
entry does not need a package; don't fabricate one. Declare required inputs by
name and flag secret inputs with `isSecret: true`; never populate a secret
`value`, `default`, example, or literal header.

**Exit:** [mcp-registry-manifest-check (#176)](https://github.com/Matsu132/dev-labs/tree/main/packages/mcp-registry-manifest-check) reports no findings. Also inspect fields the checker does not verify
against the official reference. The offline checker does not verify namespace
ownership, package ownership or package availability.

## 2. Align versions and artifact identity

For a coordinated release use one concrete release version across the server
record, package metadata and README pins. Check package identities as well:
for npm, the Registry entry's name must match the package's `mcpName`; the
package identifier describes the npm package, not the Registry name. Check the
published artifact's intended version against the local release metadata.
If a project intentionally versions artifacts independently, reconcile each
artifact pin explicitly; do not treat mismatches as automatically acceptable
or claim the Registry globally requires top-level and artifact versions to
match. Never substitute a floating tag, wildcard, or range for an exact pin.

**Exit:** [mcp-manifest-version-check (#254)](https://github.com/Matsu132/dev-labs/tree/main/packages/mcp-manifest-version-check) passes on the coordinated local manifests (at least two supported
manifests), and a human or local review confirms README pins. For an
independently versioned or remote-only release where that checker does not
apply, record the exception and manually verify each applicable version or
note the gate as not applicable; one manifest does not pass that checker.

## 3. Cross-check host installation documentation

For each documented transport and package, show the compatible host's
configuration, prerequisites, and entry point. For stdio, check the launcher,
argument order, exact package/image pin, and name of each required setting.
If the host can supply a secret through its own secret store or environment,
document the mechanism for that host; don't imply one placeholder syntax
works everywhere. Document an HTTP endpoint/transport separately if offered.
Do not execute these snippets during static review.

**Exit:** [mcp-readme-install-parity-check (#243)](https://github.com/Matsu132/dev-labs/tree/main/packages/mcp-readme-install-parity-check) passes for supported local stdio examples. Review every supported
configuration and exact pin manually as well. For remote-only/install forms the
checker cannot inspect, compare host syntax, transport, URL, and documented
header names manually without posting a request. See the
[fictional fixture and static checklist](references/example.md).

## 4. Optional Registry submission (human only)

Stop here when working as an assistant. Report local findings, applicability,
and the exact release files reviewed. Do not perform any of the steps below.

1. **Prerequisites:** A human release owner confirms the intended Registry
   target, namespace and distribution channel under the
   [official Registry requirements](https://github.com/modelcontextprotocol/registry/blob/main/docs/reference/server-json/official-registry-requirements.md).
   Exit: authorized owner, intended public visibility and exact artifact
   (or remote deployment) identified; package ownership metadata checked.
2. **Authentication:** The owner uses the documented authentication method
   for that namespace in the official quickstart. Exit: the official
   publisher confirms success for the intended Registry and namespace;
   no access material is shared with the assistant.
3. **Submission:** Only after explicit release approval, the owner submits the
   approved file using the official publisher. Exit: successful result for
   the expected name and exact version; stop on rejection and review its reason.
4. **Verification:** The owner checks the exact version in the Registry
   response or listing, rather than assuming the latest result is it.
   Exit: name, version, description, install data, transport and required
   input names match the approved files. At this point the record is verified,
   not client runtime behavior. Do not turn a missing or stale listing into
   an automatic retry.

## 5. Repeat the release gate

On each bump update `server.json`, the applicable package/bundle/plugin
metadata, README configuration pins, and the release notes together. Recheck
ownership metadata and install configuration if channel or transport changed.
Rerun steps 1 to 3 on the final candidate. Log the local outcomes or explicit
not-applicable gates with the revision ID; keep every run free of credentials.
