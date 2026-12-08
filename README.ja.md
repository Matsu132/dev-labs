# dev-labs

[English](README.md)

TypeScriptで作った、MCP関連ツールと開発者向けOSSのコレクションです。

[dev-labsのカタログを見る ↗](https://matsu132.github.io/dev-labs/)。保存したMCPカタログやツールの実行結果、処理前後の状態など、手元のデータに合ったツールを選べます。

## パッケージ

- [mcp-handler-drain-check](packages/mcp-handler-drain-check/README.md) — 非同期処理中のリクエストを待たずにハンドラーのcloseが完了する競合を、保存済みトレースからオフラインで検出します。

- [mcp-subscription-contract-check](packages/mcp-subscription-contract-check/README.md) — 購読要求と許可条件をオフラインで照合します。通常・厳格モードと基本トレースモードでは、ファイルの読み込み失敗とJSONの書式エラーを区別します。
- [mcp-resource-route-check](packages/mcp-resource-route-check/README.md) — MCPリソースのURIテンプレートが重複してマッチしないかを調べます。
- [mcp-annotation-behavior-check](packages/mcp-annotation-behavior-check/README.md) — 保存した処理前後の状態を使い、MCPツールの宣言と実際の動作が一致するかを確認します。
- [mcp-result-contract-check](packages/mcp-result-contract-check/README.md) — 保存したMCPツールの実行結果が出力スキーマに合っているかを検証します。
- [mcp-catalog-lint](packages/mcp-catalog-lint/README.md) — 保存したMCPカタログの重複名やスキーマの不備を検出します。
- [codegraph-viewer](packages/codegraph-viewer/README.md) — TypeScriptやJavaScriptの依存関係をオフラインで可視化し、ブラウザで確認できます。
- [mcp-origin-policy-check](packages/mcp-origin-policy-check/README.md) — 合成フィクスチャを使い、HostとOriginの許可ルールをオフラインで点検します。
- [mcp-pagination-guard](packages/mcp-pagination-guard/README.md) — MCPカタログのページ取得に上限を設け、項目の重複やカーソルの循環を検出します。
- [mcp-tool-pin](packages/mcp-tool-pin/README.md) — 承認済みのMCPツール定義からの変更を検出します。
- [agent-skill-lint](packages/agent-skill-lint/README.md) — Agent Skill フォルダーを公開仕様に照らしてオフラインで検査します。
- [mcpb-localization-parity-check](packages/mcpb-localization-parity-check/README.md) — 保存済みのMCPバンドル翻訳を基準マニフェストと照合します。
- [webmcp-declarative-metadata-check](packages/webmcp-declarative-metadata-check/README.md) — 保存済みのWebMCPフォームに入力項目の説明があるか確認します。
- [mcp-apps-ui-metadata-parity-check](packages/mcp-apps-ui-metadata-parity-check/README.md) — 移行前後の保存済みMCP Apps UIメタデータを照合します。

セットアップとテストの方法はパッケージによって異なります。リポジトリ直下のワークスペースを使うか、個別にセットアップするかは、各READMEを確認してください。npmへの自動公開は行っていません。

## エージェント向けスキル

- [ネットワークセキュリティレビュー](skills/network-security-review/SKILL.md) — MCPサーバーやスキル、プラグインに、想定外の外部通信や情報開示がないかを確認するチェックリストです。
- [API名変更のプレビュー](skills/dry-run-api-rename/SKILL.md) — API名変更を先にプレビューし、小さな単位で適用・テストします。
- [APIの非推奨・提供終了](skills/api-deprecation-sunset/SKILL.md) — 非推奨・提供終了予定・移行方法を分けて案内します。

[スキル一覧](skills/README.md)から、症状に合うデバッグ手順や、MCPの検証・移行ガイドを選べます。

## 保存済みサンプル

- [MCP Appsのテキスト代替](docs/mcp-apps-text-fallback/README.md) — UI拡張なしでも作業を続けられる保存済みサンプルです。

## ローカルMCPを選ぶ

3つとも、[`.nvmrc`](.nvmrc)で指定したNode.js 26.xを使い、ローカルの標準入出力（stdio）で動きます。同じサーバーの別名ではなく、起動先がそれぞれ異なります。

| サーバー | 用途 | 最初に確認するツール | 既存のローカルstdio導入手順 |
| --- | --- | --- | --- |
| Codegraph MCP | 起動時に指定した信頼できるローカルのチェックアウトで、静的な依存関係を調べます。 | `graph_overview` | [Codegraphの導入](packages/codegraph-viewer/README.md#codegraph-mcp-for-ai-coding-agents)：Codegraphのパッケージ内で依存関係を入れてビルドし、対象ディレクトリを渡して `dist/mcp.js` を起動します。 |
| Catalog Lint | 保存したMCPカタログ1件で、名前の重複や基本的なスキーマの不備を検査します。 | `lint_catalog` | [Catalog Lintのローカル導入](docs/catalog-lint-local-stdio.md)：ルートのワークスペースで対象パッケージをビルドし、ローカルの `dist/mcp.js` を起動します。下のCodex用コマンドも使えます。 |
| dev-labs Offline MCP | 保存した合成JSONを、1つのサーバーから8種類の検査にかけます。プロジェクトのディレクトリは読み取りません。 | `check_result` | [Offline MCPの導入](packages/dev-labs-offline-mcp/README.md)：ルートのロックファイルに従って依存関係を入れ、Offline MCPをビルドしてから、チェックアウト内の `packages/dev-labs-offline-mcp/bin/mcp.mjs` を起動します。 |

各設定例の名前は順に `codegraph`、`dev-labs-catalog-lint`（下のCodex例では `mcp-catalog-lint`）、`dev-labs` です。これはクライアント側の名前で、ツール名とは別です。表のツール名で、起動先を確認できます。

## CodexからCatalog Lintを使う

以下が登録するのは **Catalog Lintだけ** です。Codegraph MCPや8種類のOffline MCPは起動しません。Gitと指定のNode.jsを用意し、GitHubから直接登録します。

```sh
codex mcp add mcp-catalog-lint -- npm exec --yes --package=git+https://github.com/Matsu132/dev-labs.git#main -- mcp-catalog-lint
```

npmがパッケージを取得してビルド・キャッシュし、Codexがローカルで標準入出力（stdio）を使って起動します。デスクトップでのセットアップやツールの入力形式は、[パッケージのREADME](packages/mcp-catalog-lint/README.md#codex)を参照してください。
