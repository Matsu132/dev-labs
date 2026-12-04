# 分割されたUTF-8の文字を読み込み時に壊さない

前のチャンクの断片を保持できるよう、一つの decoder を使い続けます。入力終了時には `decode()` で確定し、合成データが途中で切れていた場合は明示的に失敗させます。任意ファイルの読取り、文字コード自動判定はしません。

リポジトリ直下から実行します。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-streamed-utf8/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/util.html#textdecoderdecodeinput-options)
