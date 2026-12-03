# Synthetic Install

```json
{
  "mcpServers": {
    "fixture": {
      "command": "npx",
      "args": [
        "-y",
        "@example/fixture@1.2.3",
        "--sample"
      ],
      "env": {
        "SYNTHETIC_REQUIRED": "inert-sample"
      }
    }
  },
  "servers": {
    "fixture": {
      "command": "uvx",
      "args": [
        "example-fixture==2.0.0"
      ],
      "env": {
        "PYTHON_SAMPLE": "inert-sample"
      }
    }
  }
}
```
