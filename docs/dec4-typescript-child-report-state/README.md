# CLI消費側で検査の不合格と子プロセスの未完了を別に扱う

合成の保存レコードでのみ使う契約です。プロセスを実際に止めたり、再実行したりしません。機械向け報告が見つからない状況に、実行済みの違反コードを割り当てません。

リポジトリ直下から、保存した合成例だけをテストします。

```sh
node --test docs/dec4-typescript-child-report-state/check.test.mjs
```

[関連する一次資料](https://nodejs.org/api/child_process.html#child_processspawnsynccommand-args-options)
