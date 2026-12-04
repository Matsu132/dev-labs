# 人が読むテスト結果と保存するTAPを分けて出力する

同じテスト結果を二つの writer に渡し、人向けと保存した構造化TAPを混ぜません。順番が対応する reporter と destination を明示します。失敗の終了コードを変更せず、出力先は合成テストが作った一時ディレクトリです。

リポジトリ直下から実行します。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-test-reporter-destinations/check.test.mjs
```

[一次資料](https://nodejs.org/api/test.html#test-reporters)
