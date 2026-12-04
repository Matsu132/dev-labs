# 保存済みパスの形式を実行OSから独立して扱う

保存レコードが形式を明示する前提で `path.win32` / `path.posix` を使い分けます。POSIXではバックスラッシュも通常の文字になるため、字面だけから形式を決めません。対象は文字列のみで、パスを開いたり存在を確認したりしません。

リポジトリ直下から実行します。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-cross-platform-path-dialects/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/path.html#windows-vs-posix)
