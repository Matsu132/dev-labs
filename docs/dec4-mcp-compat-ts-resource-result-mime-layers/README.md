# TypeScript SDKのリソース登録MIMEと各返却項目MIMEを別欄にする

登録時の一つのMIMEを成功応答の全要素へコピーすると、異種の成果物の型情報が失われる。

合成の一つの登録と二要素を用い、登録側MIMEと返却要素MIMEが別の意味を持つと示す。

`resources/list` のMIMEは固定リソース登録に対する全体の説明です。`resources/read` では列挙された `contents[]` の各要素から `mimeType` を読みます。合成例の文書とプレビューは別の型です。登録MIMEをすべての応答要素へ複製すると `image/png` が失われるため、表示側に渡す際は要素ごとの値を保持します。

[合成対照表](cases.json) は期待値資料です。#948はテンプレート内のMIME同一性。本件はTypeScriptの固定登録と成功応答要素の比較。

[一次資料](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/docs/servers/resources.md)（2026-12-04確認）。
