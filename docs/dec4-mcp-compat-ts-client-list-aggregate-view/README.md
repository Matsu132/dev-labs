# TypeScript SDK v2の一覧でカーソルなし合算と明示カーソル付き1ページを区別する

以前の「最初のAPI呼び出しは1ページ」という前提では、v2の合算を1ページ分の観測と誤記し、上限エラー時に部分結果が使えると誤解しやすい。

合成のlistPrompts・listResourcesで、カーソルなし全体、明示カーソル付き1ページ、合算上限エラーの3ケースを比較する。nextCursorの未記録を元応答に存在しなかった証明としない。

TypeScript SDK v2はカーソルを指定しない `listPrompts` / `listResources` では複数ページをまとめます。明示カーソルの呼び出しは1ページです。合算時の `nextCursor` 未出力だけから元のページが1枚だったとは言えず、上限エラー時は成功した合算を記録しません。

[合成対照表](cases.json) は静的な期待値資料です。実行や通信は行いません。

[一次資料](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/packages/client/CHANGELOG.md)（2026-12-04確認）。
