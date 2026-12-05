# Review saved Playwright download evidence

[Playwright MCP v0.0.86](https://github.com/microsoft/playwright-mcp/releases/tag/v0.0.86) notes that repeated downloads with the same suggested name receive distinct output names. [The upstream change](https://github.com/microsoft/playwright/pull/44011) checks both the reported paths and the saved contents.

This example reviews synthetic records, not live downloads. For two attempts with the same suggested name, record each destination as a canonical relative path or omit it if unknown. Compare those paths separately from comparing synthetic expected and observed contents. Distinct reported paths do not prove that the files exist or that their contents match. Equal reported paths do not establish whether an overwrite occurred. No result infers a destination or content from ordinal suffixes.

This example assumes canonical paths are already provided by the evidence producer; it does not resolve aliases, platform-specific case rules, links, or the filesystem. String contents stand in for synthetic payloads, including valid empty strings. Missing or non-string contents remain unverified.

Run `node --test docs/dec5-playwright-download-evidence/check.test.mjs` from the repository root. No browser, server, downloads, writes to artifact paths, or third-party dependency are needed.
