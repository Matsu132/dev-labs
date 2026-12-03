# Synthetic Install

```json
{
  "mcpServers": {
    "old": {
      "command": "npx",
      "args": [
        "-y",
        "@example/old"
      ],
      "env": {
        "SYNTHETIC_REQUIRED": "inert-secret"
      }
    },
    "cmd": {
      "command": "inert-unknown",
      "args": [
        "@example/fixture"
      ]
    },
    "reverse": {
      "command": "npx",
      "args": [
        "@example/fixture"
      ],
      "env": {
        "SYNTHETIC_EXTRA": "inert-secret"
      }
    }
  }
}
```
