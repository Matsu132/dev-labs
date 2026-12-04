# 独立した合成ファイルを moduleDetection で明示的に分離する

import/export のないファイルをスクリプトとしてまとめる場合と、独立モジュールとして型検査する場合を比較します。ブラウザなどの実際のスクリプト起動方式まで同じになるわけではありません。

リポジトリ直下から既存の TypeScript 7 コンパイラを指定します。依存インストール、外部通信、配布はありません。

```sh
TSC=/path/to/tsc node --test docs/dec4-typescript-module-detection-force/check.test.mjs
```

[TypeScript 公式ドキュメント](https://www.typescriptlang.org/tsconfig/#moduleDetection)
