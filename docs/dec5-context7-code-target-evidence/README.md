# Context7のコード検索記録でリポジトリと参照バージョンを分ける

[Context7 MCP 4.9.4](https://github.com/upstash/context7/releases/tag/%40upstash%2Fcontext7-mcp%404.9.4)（2026-12-04 UTC）は、コード検索系に `repo` を追加し、旧 `libraryId` も別名として残しました。[変更時のテスト](https://github.com/upstash/context7/commit/7f55f9d)では、明示した `version` がURL由来のrefより優先され、どちらもない場合はバージョン指定が残りません。

[合成例](cases.json)では、入力キー、記録済みのリポジトリ識別子、明示バージョン、URLから記録したrefを独立した欄に置きます。同じ識別子なら入力キーが旧・新のどちらかを理由に別リポジトリ扱いしません。両方にバージョン指定があれば値を比較し、どちらかが未指定なら比較結果は未記録とします。別リポジトリ間は参照バージョンを比較しません。

比較しているのは**指定された参照**です。同じブランチ名でも同じコミットを読んだ証拠にならず、未指定を既定ブランチや任意の版で補うこともしません。URLの解析、ソースの取得、Context7やGitHubへの接続は行いません。

```sh
node --test docs/dec5-context7-code-target-evidence/check.test.mjs
```
