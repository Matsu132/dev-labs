# SDK v2でUriTemplateのimportのみを移す

v1の `@modelcontextprotocol/sdk/shared/uriTemplate.js` は、v2では利用側に合わせて `@modelcontextprotocol/server` または `@modelcontextprotocol/client` の公開トップレベル出口に移る。どちらに移すかはファイルがサーバー側かクライアント側かで決め、テンプレート文字列や既存のURIを同時に書き換えない。

[合成の期待値表](cases.json)は `memo://drafts/{code}` を対象に、一致時の値、固定部分が異なる場合の不一致、変数からの展開を別行として保存する。英数字のみを用いた例で、一般のURIエンコードやテンプレート優先順位は検証しない。

レビュー順:
1. 変更後に残ったv1 importを棚卸しする。
2. 移行前後で同じテンプレートと入力を使った期待値を比較する。
3. import変更と期待結果変更の差分を分け、URI変更が必要なら別の理由を残す。

一次資料: [公式TypeScript SDKで挙動を維持するAPI](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/skills/mcp-typescript-sdk-upgrade-to-v2/references/unchanged-apis.md)（2026-12-04確認）。合成表はSDK実行結果ではなく期待値で、URIには接続しない。
