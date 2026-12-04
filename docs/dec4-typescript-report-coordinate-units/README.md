# 診断のレコード番号とソース座標を混同しない

合成のレコード番号は0始まりのままです。ソース行・列だけを1始まり表示に変え、列の単位は明示します。UTF-16列は絵文字を見た目の一文字と数える列とは異なり、ここではUTF-16を宣言した契約だけが対象です。

リポジトリ直下から合成例を実行します。依存や外部通信なし。

```sh
node --test docs/dec4-typescript-report-coordinate-units/check.test.mjs
```

[一次資料](https://microsoft.github.io/language-server-protocol/specifications/lsp/3.17/specification/#position)
