# プロジェクト参照の依存順と宣言をローカル2パッケージで確認する

app から library を参照し、解決に必要な宣言を `tsc -b` で依存順に作ります。クリーンな一時出力で、生成した宣言の型と生成したアプリの実行結果を確認します。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、通信、公開は不要です。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-ts-project-reference-build/check.test.mjs
```

[TypeScript 公式ドキュメント](https://www.typescriptlang.org/docs/handbook/project-references.html)
