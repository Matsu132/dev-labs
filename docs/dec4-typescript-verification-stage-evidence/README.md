# ビルド・型検査・CLI実行の証跡を同じheadごとに別々に示す

型検査の成功は実行テストの成功ではありません。合成の3種類の証跡で、対象のheadと検査区分がそろうことを別々に確認します。複数結果の優先順も推定しません。

リポジトリ直下から合成例を実行します。依存や外部通信なし。

```sh
node --test docs/dec4-typescript-verification-stage-evidence/check.test.mjs
```

[一次資料](https://docs.github.com/en/rest/checks/runs#get-a-check-run)
