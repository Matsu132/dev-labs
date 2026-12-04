# Expose MCP catalog filter counts without moving focus

Start with a status element present before any input. The demo updates the existing text node and deliberately does not move focus. Try “catalog”, then “unmatched” to obtain one result, then zero; verify focus and spoken behavior manually on your supported browser and assistive technology. The local assertion checks the markup and the stated zero-result branch, not announcement behavior.

Compare [the intended example](example.html) with [the incomplete example](comparison.html). Both are standalone synthetic pages; no assets are fetched and nothing is deployed. [Primary reference](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html).

Check the intended structural difference with Python 3: `python docs/dec4-a11y-filter-status/check.py`.
