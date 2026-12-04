# 表示用に並べ替えても保存レポートの診断順や内容を変えない

保存済みの配列をそのまま並べ替えず、表示用に別の配列とレコードを作ります。readonly は型の境界を守るもので、実行時に値を凍結する仕組みではありません。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、外部通信、配布はありません。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-readonly-report-projection/check.test.mjs
```

[一次資料](https://www.typescriptlang.org/docs/handbook/2/objects.html#readonly-properties)
