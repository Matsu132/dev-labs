# PHP MCP SDKの遅延登録読み込みでbuild成功と初回目録取得を区別する

PHP SDK 0.7.0の変更履歴は登録の遅延読み込みを既定にした。構築の成功と登録済み要素の確認は別の記録にする。`setLazyLoading(false)` は従来の構築時読み込みに戻す選択肢。表は架空の読み込み失敗をどの段階に対応づけるかを示すのみ。

[合成の比較表](cases.json) は資料で、ローダー・SDK・ネットワークは動作させません。

[公式PHP SDK変更履歴](https://github.com/modelcontextprotocol/php-sdk/blob/main/CHANGELOG.md)（2026-12-04確認）。
