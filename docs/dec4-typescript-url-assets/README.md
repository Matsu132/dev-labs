# ESM で実行ディレクトリに依存せずパッケージ同梱ファイルを読む例

`new URL('./label.txt', import.meta.url)` は実行中のローカル ESM モジュールに固定した同梱ファイルを指します。`readFileSync('./label.txt')` は呼び出し側の作業ディレクトリ基準になってしまうため、同梱アセットの読み出しには不向きです。入力されたパスを受け取ったり、外部 URL を取得したりする例ではありません。

## ローカルで確認

リポジトリ直下から実行します。依存インストール、公開、外部接続は不要です。

```sh
node --test docs/dec4-typescript-url-assets/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/esm.html#importmetaurl)
