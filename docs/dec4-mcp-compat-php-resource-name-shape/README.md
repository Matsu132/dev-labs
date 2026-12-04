# PHP MCP SDK 0.8.0でリソースnameを旧SDKの文字制約と区別する

PHP SDK 0.8.0の記録では `ResourceDefinition` と `ResourceTemplate` の `$name` に対するSDK独自のパターンが取り除かれた。文字列としてのnameと、リソース選択で使うURIまたはテンプレートを別扱いにする。URLの構文、命名基準、全ホスト互換性を判定するものではない。

[合成の比較表](cases.json) は資料で、ローダー・SDK・ネットワークは動作させません。

[公式PHP SDK変更履歴](https://github.com/modelcontextprotocol/php-sdk/blob/main/CHANGELOG.md)（2026-12-04確認）。
