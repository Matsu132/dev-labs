# PHP MCP SDKの配列形式プロンプトで保存メタデータ欠落を点検する

PHP SDK 0.8.0の変更履歴は、plain array形式のプロンプト内容で `annotations`、`_meta`、`mimeType` が脱落していた問題を修正したと記録している。合成記録はブロック全体の型とは別に、対象3欄だけの期待値を保存する。欄が元々なかった場合を「修正後も落ちた」と誤認しない。

[合成の比較表](cases.json) は資料で、ローダー・SDK・ネットワークは動作させません。

[公式PHP SDK変更履歴](https://github.com/modelcontextprotocol/php-sdk/blob/main/CHANGELOG.md)（2026-12-04確認）。
