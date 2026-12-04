# READMEに掲載した合成JSON例を保存フィクスチャと照合する

この例は自分で用意した固定マーカー直後の、トップレベルの JSON フェンスだけを対象にします。CommonMark全体の解析や shell コマンド実行はしません。整形差ではなく JSON 構造の差を確認します。

<!-- fixture: sample-report -->
```json
{
  "findings": [
    {"code": "EXAMPLE"}
  ]
}
```

リポジトリ直下から実行します。外部通信なし。

```sh
node --test docs/dec4-typescript-readme-json-fixture-parity/check.test.mjs
```

[一次資料](https://spec.commonmark.org/current/#fenced-code-blocks)
