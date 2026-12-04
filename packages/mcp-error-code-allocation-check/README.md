# Saved MCP error code allocation check

Run `node index.mjs fixture.json` on Node 26.14.0 or later within 26.x. Provide synthetic integers and abstract purpose labels only.

```json
{"version":"2026-07-28","rows":[{"code":-32602,"purpose":"jsonrpc_standard"},{"code":-32022,"purpose":"mcp_defined"},{"code":1000,"purpose":"application"}]}
```

The [dated MCP error-code policy](https://modelcontextprotocol.io/specification/2026-07-28/basic#error-codes) uses JSON-RPC's five standard errors, sets aside -32000 through -32019 for existing implementation use, and reserves -32020 through -32099 for defined MCP errors. The recognized current MCP definitions are -32020, -32021 and -32022. Retired codes -32002 and -32042 are not permitted in this modern wire profile, even though newer clients may read the former from older peers. Other integers inside the JSON-RPC reserved interval -32768 through -32000 are not assigned here. Use `existing_implementation` only as a classification of legacy allocation, not a recommendation for new code. New application-defined errors should be outside the reserved JSON-RPC interval.

This compares *allocation only*, not whether a code's specified meaning matches a particular operation. No earlier revision, full JSON-RPC message, error string, data object, or runtime target is parsed or accepted. Reports only fixed labels, severity, and zero-based row indexes. Limits: one regular UTF-8 file up to 256 KiB, 512 rows, safe integer codes. Exit 0 no errors, 1 mismatch, 2 invalid input. Tests: `node --test`.
