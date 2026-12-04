# MCPのCIで出力の検査に失敗しても元のCLI終了コードを記録する

Bashの `pipefail` が返すのは右端の非0の終了コードです。両側が失敗したとき、CLI固有のコードを失わないようにします。

| 生成側 | 検査側 | パイプ全体 | 読み取れること |
| --- | --- | --- | --- |
| 5 | 0 | 5 | 生成側のみ失敗 |
| 0 | 1 | 1 | 検査側のみ失敗 |
| 5 | 1 | 1 | 両側失敗。全体の1だけでは前の行と区別できない |

[合成のBash例](compare.sh)は固定JSONを一行出す関数と、その一行だけを読む関数を使います。Bashの `PIPESTATUS` と `$?` をパイプ直後の**同じ代入**でコピーします。個々の状態を確認する前にログ出力や別の代入を挟むと配列が更新されるので注意します。このスクリプトでは失敗を観測するため `errexit` を有効にしていません。実CIへ移す場合はコマンドごとの状態を保存してから、明示した優先順位でジョブの終了コードを返します。

```sh
bash docs/dec4-mcp-compat-preserve-pipeline-exits/compare.sh
```

[期待される出力](expected.txt)。[公式Inspector CIガイド](https://github.com/modelcontextprotocol/inspector/blob/main/docs/cli-smoke-testing.md)（2026-12-04確認）。Inspector・実サーバー・外部サービスは実行しません。
