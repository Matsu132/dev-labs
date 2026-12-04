# dev-labs

[English](README.md)

TypeScriptで作った、MCP関連ツールと開発者向けOSSのコレクションです。

[dev-labsのカタログを見る ↗](https://matsu132.github.io/dev-labs/)。保存したMCPカタログやツールの実行結果、処理前後の状態など、手元のデータに合ったツールを選べます。

## パッケージ

- [mcp-subscription-contract-check](packages/mcp-subscription-contract-check/README.md) — MCPの購読要求と許可された条件をオフラインで照合します。
- [mcp-resource-route-check](packages/mcp-resource-route-check/README.md) — MCPリソースのURIテンプレートが重複してマッチしないかを調べます。
- [mcp-annotation-behavior-check](packages/mcp-annotation-behavior-check/README.md) — 保存した処理前後の状態を使い、MCPツールの宣言と実際の動作が一致するかを確認します。
- [mcp-result-contract-check](packages/mcp-result-contract-check/README.md) — 保存したMCPツールの実行結果が出力スキーマに合っているかを検証します。
- [mcp-catalog-lint](packages/mcp-catalog-lint/README.md) — 保存したMCPカタログの重複名やスキーマの不備を検出します。
- [codegraph-viewer](packages/codegraph-viewer/README.md) — TypeScriptやJavaScriptの依存関係をオフラインで可視化し、ブラウザで確認できます。
- [mcp-origin-policy-check](packages/mcp-origin-policy-check/README.md) — 合成フィクスチャを使い、HostとOriginの許可ルールをオフラインで点検します。
- [mcp-pagination-guard](packages/mcp-pagination-guard/README.md) — MCPカタログのページ取得に上限を設け、項目の重複やカーソルの循環を検出します。
- [mcp-tool-pin](packages/mcp-tool-pin/README.md) — 承認済みのMCPツール定義からの変更を検出します。
- [agent-skill-lint](packages/agent-skill-lint/README.md) — Agent Skill フォルダーを公開仕様に照らしてオフラインで検査します。

セットアップとテストの方法はパッケージによって異なります。リポジトリ直下のワークスペースを使うか、個別にセットアップするかは、各READMEを確認してください。npmへの自動公開は行っていません。

## エージェント向けスキル

- [ネットワークセキュリティレビュー](skills/network-security-review/SKILL.md) — MCPサーバーやスキル、プラグインに、想定外の外部通信や情報開示がないかを確認するチェックリストです。

[スキル一覧](skills/README.md)から、症状に合うデバッグ手順や、MCPの検証・移行ガイドを選べます。

## Codexから使う

GitとNode.js 26 LTS（26.14.0以上の26.x。詳細は `.nvmrc`）を用意すると、GitHubからMCPサーバーを直接登録できます。

```sh
codex mcp add mcp-catalog-lint -- npm exec --yes --package=git+https://github.com/Matsu132/dev-labs.git#main -- mcp-catalog-lint
```

npmがパッケージを取得してビルド・キャッシュし、Codexがローカルで標準入出力（stdio）を使って起動します。デスクトップでのセットアップやツールの入力形式は、[パッケージのREADME](packages/mcp-catalog-lint/README.md#codex)を参照してください。
