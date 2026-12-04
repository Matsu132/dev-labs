# 表示だけの操作と状態変更の操作を分ける

架空の検査画面には『入力例を見る』『条件を変更』『結果を確認』があります。別セクションへの移動はリンク、編集状態を切り替えるローカル操作はボタンとし、語だけでなく操作の目的を分けます。これは静的マークアップだけで、保存や適用を実装しません。

[合成例](fixture.json)。Node標準検証: `node --test docs/dec4-agent-skill-explicit-control-intent/fixture.test.mjs`。

一次資料: [公式資料](https://design-system.service.gov.uk/components/button/)。
