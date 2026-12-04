# 対話端末だけに診断を装飾し、パイプされた結果をJSONのままにする

診断は対話的な標準エラーだけを装飾し、データを読むための標準出力は JSON のままにします。端末相当の分岐は合成フラグで確認し、実際のパイプでは装飾しないことをテストします。端末の配色や強制カラー設定全体を扱うものではありません。

リポジトリ直下から実行する合成テストです。

```sh
node --test docs/dec4-typescript-cli-non-tty-report/check.test.mjs
```

[Node.js 公式資料](https://nodejs.org/api/tty.html)
