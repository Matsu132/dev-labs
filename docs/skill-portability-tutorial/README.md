# Agent Skillを別ホストへ移す前のローカル確認

同じ架空タスク（入力 `ready` を `status: ready` にする）でも、任意のメタデータや補助ファイルの扱いはホストごとに違い得ます。形式検査に通ったことと、そのホストで使えることは別です。[Agent Skills仕様](https://agentskills.io/specification#allowed-tools-field) では `allowed-tools` は実験的な任意項目です。

リポジトリ直下から[指定のNode.js](../../.nvmrc)で、[既存の移植性チェッカー](../../packages/agent-skill-portability/README.md)を実行します。インストール、認証、ホスト設定、Skillや補助ファイルの実行はしません。

```sh
node packages/agent-skill-portability/index.mjs docs/skill-portability-tutorial/fixtures/common/status-label-demo
node packages/agent-skill-portability/index.mjs docs/skill-portability-tutorial/fixtures/optional-field/status-label-demo
node packages/agent-skill-portability/index.mjs docs/skill-portability-tutorial/fixtures/optional-and-helper/status-label-demo
node --test docs/skill-portability-tutorial/smoke.test.mjs
```

## 何が変わったか比べる

1. **共通版**は必須の名前と説明、ホストに依存しない本文だけ。終了0、分類 `portable`、指摘なしです。これは既知のシグナルが見つからないという意味で、ホスト互換性の保証ではありません。
2. **任意項目を加えた版**は本文を変えず `allowed-tools` を追加。終了1、`HOST_EXTENSION` が1件です。これは移植性上の確認項目であり、特定のホストだけが対応するという意味ではありません。例にある宣言を使ってツールを呼びません。
3. **補助ファイルも加えた版**は同じ任意項目に加え、`scripts/` に未定義のランタイム名を1行目だけに持つ無害なテキストファイルがあります。終了1、`HOST_EXTENSION` と `SCRIPT_RUNTIME_UNKNOWN` が別々に出ます。ファイルは実行せず、仮のランタイムも用意しません。

## 目で確認して残すこと

- 共通版の本文だけを読み、同じ2入力 `ready` と `waiting` が、それぞれ `status: ready` と `status: unknown` になることを読み合わせます。任意項目や補助ファイルがなくても、この作業は完結します。
- 実際に移す前には、対象ホストの公開ドキュメントで、スキルの検出場所、任意項目のサポート、補助ファイルへの参照方法、許可の扱いを確認します。ランタイムが必要な実物ならホスト側の実行可否も別に確認します。
- 手元で確認できていないものは「未確認」と記録します。この比較ではホストごとの発見、起動、権限、応答品質は検証しません。最低限の共通版と、使うホストが決まってから追加する要素を分けます。
