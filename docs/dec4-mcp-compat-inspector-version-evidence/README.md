# Inspectorの版確認が成功しても接続確認済みとは扱わない例

公式LauncherではWeb・CLI・TUIの版表示はいずれもルートパッケージ版を表示して起動せずに終わります。保存した版の証跡の一致と、接続の確認有無を別欄にします。 `missing` のケースで観測済みの版が一致していても全モードは一致確認できません。入力例は接続情報を含まないため接続はすべて未確認です。

[合成データ](cases.json)と[小さな読解例](interpret.mjs)は、実際のInspector出力の全スキーマを検証するものではありません。合成記録の読み分けだけを確認します。

```sh
node --test docs/dec4-mcp-compat-inspector-version-evidence/interpret.test.mjs
```

[一次資料](https://github.com/modelcontextprotocol/inspector/blob/main/clients/launcher/README.md)（2026-12-04確認）。実ツール、サーバー接続や負荷テストは行いません。
