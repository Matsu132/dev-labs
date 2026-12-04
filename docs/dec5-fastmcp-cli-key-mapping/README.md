# 生成CLIの別名と元スキーマキーを保存表で照合する

[FastMCP v4.2.7](https://github.com/PrefectHQ/fastmcp/releases/tag/v4.2.7)（2026-12-04 UTC）の [修正PR #6670](https://github.com/PrefectHQ/fastmcp/pull/6670) は、CLI生成時に同じ名前に変換される引数を区別し、送信する引数では元のキーを残す変更を記載しています。この例は、その命名アルゴリズムや実際に生成されるフラグ名を再現するものではありません。

たとえば、キー `item-name` と `item_name` に別のフラグができても、両方が同じ元キーに戻ったり値が入れ替わったりすれば、渡したかった入力とは異なります。[合成例](cases.json) では元キー・生成フラグ名・値を1行に記録し、観測表のフラグが重複しないことと、元キーと値が独立した期待値に合うことを確かめます。フラグの接尾辞そのものは採点しません。

- `DUPLICATE_FLAG`：同じ生成フラグが複数の行に現れた
- `DUPLICATE_KEY` / `MISSING_KEY` / `UNEXPECTED_KEY`：元キーの重複・欠落・余分なキー
- `VALUE_MISMATCH`：想定した元キーに値が対応していない

```sh
node --test docs/dec5-fastmcp-cli-key-mapping/check.test.mjs
```

既存の [カタログ衝突検査](../../packages/mcp-catalog-collision-check/) とは別に、1つのツール内の引数の対応だけを見ます。FastMCPや生成CLIを起動せず、コマンドも組み立てず、ネットワークに接続しません。
