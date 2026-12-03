# Security Policy Readiness

Review a **synthetic saved file inventory** and policy text, not a live repository. [GitHub's security policy guide](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/configure-vulnerability-reporting/add-security-policy) describes documenting reporting routes and supported versions. This is a local readiness hint, not Scorecard, a vulnerability scan, or proof of a working or private reporting channel.

From this package on Node.js 26 LTS:

```sh
npm test
npm run check -- examples/ready.json
npm run check -- examples/not-ready.json
```

Pass one regular local UTF-8 JSON file with a `files` array of distinct, relative file names, and optional `policies` object keyed by listed policy path. Each value is a saved synthetic Markdown string. The recognized names are `.github/SECURITY.md`, `SECURITY.md`, and `docs/SECURITY.md`. If multiple are listed, the checker reports each independently rather than choosing a preference. It never opens listed paths or contacts addresses.

Checks are intentionally simple:

- A missing policy or not-saved policy text has its own code. Empty text or fewer than 160 trimmed characters is a finding.
- A contact route is an email-shaped string or HTTPS URL on a reporting/contact line or below a reporting/disclosure/contact heading. HTML-commented routes and the standard example.com/net/org placeholders do not count.
- Version guidance is a supported/unsupported versions heading with substantive version text, or a Version/Supported Markdown table with at least one populated version row.
- Placeholder codes cover literal `TODO`/`TBD`, bracketed insert/replace/add prompts, generic template instruction wording, and example contact addresses.

Reports contain fixed recognized paths, booleans and codes only: no policy text, addresses, input paths or unrelated file names. Exit 0 means no findings, exit 1 means one or more gaps, and exit 2 means malformed input. Bounds are 1 MiB for the inventory, 4,096 file names up to 1,024 characters each, and 32,768 characters per saved policy. No network calls, contacts, external dependencies, or writes are performed.
