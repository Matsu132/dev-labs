# 固定したSDK版にSkills拡張が含まれるか確認する

[Skills over MCPの実装一覧](https://github.com/modelcontextprotocol/ext-skills/blob/main/docs/implementations.md#sdks-and-frameworks)には、拡張の実装状況と、特定の配布版での提供状況が並びます。実装状況の `beta` だけで固定版への同梱を判定しません。

## 上流資料の読み方

- Ruby: [v1.9.0のリリース](https://github.com/modelcontextprotocol/ruby-sdk/releases/tag/v1.9.0)（2026-11-03）は、Skills拡張をこの版で追加したと明記しています。
- Python: [実装PR #3485](https://github.com/modelcontextprotocol/python-sdk/pull/3485)（2026-10-11にマージ）は実装の根拠です。このPRだけでは、特定の配布バージョンへの同梱は確認できません。

## 保存した証拠の分類

| 結果 | 必要な証拠 |
| --- | --- |
| `RELEASE_CONFIRMED` | 同じSDK・同じ固定版のリリース資料に同梱の明記がある |
| `MERGED_ONLY` | SDKの上流マージは記録されているが、固定版に同梱したという資料はない |
| `UNCONFIRMED` | いずれの証拠もない。未対応とは断定しない |

SDK名と版は入力で正規化しておき、例では完全一致だけを扱います。上流のマージと固定版のリリースは別々の観測で、別の版の資料から自動で引き継ぎません。開発状況のメモにある `beta` も、公開版や有効化の証拠には使いません。

```sh
node --test docs/dec5-mcp-skills-release-evidence/check.test.mjs
```

テストの入力は合成例で、外部資料の読み取り、SDKのインストール、最新バージョンの取得、接続、互換性、有効化や権限の検証は行いません。
