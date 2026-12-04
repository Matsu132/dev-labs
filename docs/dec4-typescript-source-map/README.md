# ビルド後の例外行をソースマップ付きのローカル合成例で追う

`fixture/dist/demo.mjs` は手で作った1行の生成物です。隣の `demo.mjs.map` で元の `fixture/start.ts` の3行目に対応します。Node のスタック先頭フレームは既定と `--enable-source-maps` で異なります。配布物にマップを含めるかは個別に判断し、共有ログに元ファイル名を必要以上に載せないようにします。この fixture はコンパイラ設定や本番ログを編集しません。

## ローカルで確認

リポジトリ直下から実行します。依存インストール、公開、外部接続は不要です。

```sh
node --test docs/dec4-typescript-source-map/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/cli.html#--enable-source-maps)
