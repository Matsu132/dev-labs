# Local stdio setup: Windows paths with spaces

This example uses fictional paths and a local stdout/argv probe. It does not install Node, edit a host's settings, or connect to a server. Use only local files you own and expect to run.

In PowerShell, the call operator runs the quoted executable path. Quote the script path and each argument containing spaces separately.

```powershell
'demo' | & 'C:\Program Files\nodejs\node.exe' 'C:\My Workspace\dev-labs\docs\windows-stdio-paths\stdio-probe.mjs' 'toy label'
```

Expected stdout (one line) after adapting the fictional paths to the local checkout:

```text
{"args":["toy label"],"stdin":"demo"}
```

The pipeline supplies one line of stdin and closes it. The probe accepts LF or CRLF and is not an MCP server. If the executable path alone has a space, keep it quoted in the command; if the script path alone has a space, keep that argument quoted. The quotes are PowerShell syntax, not part of the path.

For a host that supports the `mcpServers` configuration shape, translate the executable into `command` and the script path and label into separate `args` elements. JSON escaping doubles backslashes; it does not add quote characters inside the values. This is an inert template illustrating the mapping; do not load it as an MCP server configuration because the probe does not implement the MCP handshake.

```json
{
  "mcpServers": {
    "toy-path-example": {
      "command": "C:\\Program Files\\nodejs\\node.exe",
      "args": [
        "C:\\My Workspace\\dev-labs\\docs\\windows-stdio-paths\\stdio-probe.mjs",
        "toy label"
      ]
    }
  }
}
```

Common mistakes:

- In PowerShell, combining both paths into one string after `&` asks PowerShell to look for one command with that entire name. Quoting the executable but not a script path containing spaces can split the script path into several tokens.
- In a host JSON array, splitting the script path at a space produces two arguments, not one path. Adding literal shell quote characters to a JSON value can change the path received by the child.

Run `node --test docs/windows-stdio-paths/stdio.test.mjs` from the repository root. It uses a local child process without a shell, exercises real pipe stdin/stdout, and contrasts a split path with a correctly preserved path. The local Node tests verify child-process argument boundaries. The scoped Windows CI workflow also runs the PowerShell call-operator example using owned temporary files, with spaces in both paths. Neither check exercises a particular MCP host or an MCP protocol handshake.

Sources: [MCP: connect to local servers](https://modelcontextprotocol.io/docs/develop/connect-local-servers), [PowerShell call operator](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_operators#call-operator-), [PowerShell parsing](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_parsing).
