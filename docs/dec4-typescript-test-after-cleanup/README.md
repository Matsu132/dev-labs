# 一時フィクスチャをテスト失敗時でも後片付けする

一時領域を作った直後に `t.after` へ登録すると、テスト本体で普通のアサーションが失敗した場合にも片付けられます。例は親のテストが作った専用一時ディレクトリ内に限り、プロセスを強制終了した場合は保証しません。

リポジトリ直下から実行する合成テストです。

```sh
node --test docs/dec4-typescript-test-after-cleanup/check.test.mjs
```

[Node.js 公式資料](https://nodejs.org/api/test.html#contextafterfn-options)
