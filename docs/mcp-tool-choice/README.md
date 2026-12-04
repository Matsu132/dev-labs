# 似たMCPツールの説明を、人が選べる形にする

架空のラベル用ツールを二つだけ使います。一方は見た目のプレビュー、もう一方は元の文字列の長さ判定です。[MCP Tools仕様](https://modelcontextprotocol.io/specification/2025-11-25/server/tools)ではツール名と説明を宣言できますが、利用者が目的を読み分けられるかは別の問題です。

## 1. 変更前は区別できるか

[プレビュー側](before-preview.json) と [長さ判定側](before-check.json) は、違うサーバーなのに名前がどちらも `label`、説明も「ラベルを処理する」だけです。引数も同じです。まず両方の保存カタログを既存の衝突チェッカーに渡します。すべてのコマンドはリポジトリ直下で[指定のNode.js](../../.nvmrc)を使います。

```sh
node packages/mcp-catalog-collision-check/cli.mjs docs/mcp-tool-choice-tutorial/before-preview.json docs/mcp-tool-choice-tutorial/before-check.json
```

終了コード **1**、所見は `CROSS_CATALOG_NAME`（同じ名前）と `IDENTICAL_DESCRIPTION`（正規化すると同じ説明）です。意味の類似を評価した結果ではありません。[説明文チェッカー](../../packages/mcp-tool-description-check/README.md)も、各変更前カタログで短い説明と英語の用途の手掛かりがないことを検出します。英語の手掛かりはあくまでこの検査の字面のルールです。

## 2. 使う場面・使わない場面・返すものを分ける

| 変更後 | 使う場面 | 使わない場面 | 宣言で示す戻り値 |
| --- | --- | --- | --- |
| [`label_preview_text`](after-preview.json) | 整形後の文字列を見たい | 長さ制限の可否を判定したい | 保存せず、整形された文字列 |
| [`label_check_length`](after-check.json) | 元の文字列が長さ制限に収まるか知りたい | 整形後の見た目を見たい | 可否の真偽値と、元の文字列の文字数 |

変えたのは名前と説明です。実際のツールで名前を変えるなら、既存の利用側に影響し得ます。この演習には実装や接続先はありません。

```sh
node packages/mcp-catalog-collision-check/cli.mjs docs/mcp-tool-choice-tutorial/after-preview.json docs/mcp-tool-choice-tutorial/after-check.json
node --test docs/mcp-tool-choice-tutorial/smoke.test.mjs
```

変更後の衝突チェックは **終了0**、所見なしです。スモークテストでは事前にビルドした説明文チェッカーも使い、変更前は両方に所見が出て、変更後は出ないことを確認します。

## 3. 人が説明だけ読んで選ぶ

1. 「前後に空白がある `  春  ` を画面に出すとき、整形後のラベル文字列を見たい。保存も可否判定も不要。」→ **`label_preview_text`**。求めるのは整形後の文字列で、長さが収まるかどうかではありません。
2. 「`  春  ` を整形せず、そのまま送ったときに制限内かと元の文字数を知りたい。」→ **`label_check_length`**。元の文字列の可否と文字数が必要で、表示用の値では答えられません。

ここでは説明に基づく手動の読み合わせだけを行います。チェックが通っても、モデルの選択精度や実際の戻り値は証明しません。モデル、ツール、サーバーは起動しません。
