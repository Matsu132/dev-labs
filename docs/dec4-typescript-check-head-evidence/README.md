# 保存済み検査結果は依頼されたコミットと一致するときだけ現在の根拠にする

照合するのは依頼したコミットと保存結果の対象コミットです。一致は対応する結果だという意味であり、検査が成功したとは限りません。保存オブジェクトだけを扱い、GitHubの接続やマージは行いません。

リポジトリ直下から合成例を実行します。依存や外部通信なし。

```sh
node --test docs/dec4-typescript-check-head-evidence/check.test.mjs
```

[一次資料](https://docs.github.com/en/rest/checks/runs#get-a-check-run)
