# 既知診断コードの型網羅と将来の未知コードを成功にしない

既知のコードに分岐を足し忘れた場合は型チェックで止め、外部から受け取った未対応コードは成功と区別します。未知の原文は返しません。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、外部通信、配布はありません。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-typed-diagnostic-code-coverage/check.test.mjs
```

[一次資料](https://www.typescriptlang.org/docs/handbook/2/narrowing.html#exhaustiveness-checking)
