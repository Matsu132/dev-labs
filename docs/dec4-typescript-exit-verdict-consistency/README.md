# 終了コードと構造化報告の矛盾を成功にしない

この対応は合成CLIが明示的に定めた契約にだけ適用します。終了コードが持つ意味はCLIごとに違うため、任意のCLIに適用してはいけません。矛盾から優先する側を推測しません。

リポジトリ直下から、保存した合成例だけをテストします。

```sh
node --test docs/dec4-typescript-exit-verdict-consistency/check.test.mjs
```

[関連する一次資料](https://nodejs.org/api/process.html#processexitcode)
