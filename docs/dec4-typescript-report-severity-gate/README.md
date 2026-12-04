# 重大度の表示とCIゲートの判断を同じ値として扱わない

指摘の表現は保存し、ゲート判定は明示した別の方針から判断します。これは小さな合成例で、SARIFに準拠する判定器ではありません。厳格さを変更しても指摘の重大度自体は書き換えません。

リポジトリ直下から合成例を実行します。依存や外部通信なし。

```sh
node --test docs/dec4-typescript-report-severity-gate/check.test.mjs
```

[一次資料](https://docs.oasis-open.org/sarif/sarif/v2.1.0/os/sarif-v2.1.0-os.html)
