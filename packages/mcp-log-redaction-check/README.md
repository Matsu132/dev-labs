# MCP Log Redaction Check

Offline scanner for saved MCP `notifications/message` JSONL traces. It flags common credential patterns and email addresses before structured log data is retained or shared.

## Features

- Scans MCP logging notifications, not arbitrary tool results.
- Detects private-key markers, bearer credentials, common secret assignments, AWS access-key IDs and email addresses.
- Reports line, JSON path and rule only; never prints matched values.
- Exit code 1 for credential findings, 2 for input/usage errors, 0 otherwise.
- No runtime dependencies and no network access.

## Usage

Requires Node.js 26.14+.

```sh
npm install
npm run lint
npm run typecheck
npm test
node dist/src/cli.js examples/logs.jsonl
```

Input is newline-delimited JSON-RPC messages. Example:

```json
{"jsonrpc":"2.0","method":"notifications/message","params":{"level":"info","data":{"event":"ready"}}}
```

## 日本語

保存済みのMCP `notifications/message` JSONLログをオフラインで検査します。秘密鍵マーカー、Bearer認証情報、APIキー等の代入、AWSアクセスキーID、メールアドレスを検出します。検出値そのものは出力せず、行番号・JSONパス・ルール名のみを表示します。

```sh
node dist/src/cli.js examples/logs.jsonl
```

ヒューリスティック検査のため、未知の秘密形式、分割・難読化された値、ログ以外の通知は網羅しません。安全性を保証するものではなく、共有前のレビュー補助です。

## License

MIT
