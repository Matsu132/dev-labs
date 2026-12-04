# lib で認識できるAPIと実行環境に実装されたAPIを区別する

型宣言のライブラリを増やすとコンパイラで使えるAPI型は変わりますが、この合成出力ではAPI呼び出しが残ります。古い実行環境にポリフィルが追加されたと説明しません。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、外部通信、配布はありません。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-lib-types-vs-runtime/check.test.mjs
```

[TypeScript 公式ドキュメント](https://www.typescriptlang.org/tsconfig/#lib)
