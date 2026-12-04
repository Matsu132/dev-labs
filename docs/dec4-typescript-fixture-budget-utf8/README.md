# 合成テキストの出力上限を文字数ではなくUTF-8バイトで測る

書き込む文字列と同じUTF-8エンコードを `Buffer.byteLength` に指定して比較します。JSON全体に上限があるなら、フィールド単体ではなく改行も含めた最終文字列に対して行います。入力受付や切り詰めのロジックは追加しません。

リポジトリ直下から実行します。依存・外部通信なし。

```sh
node --test docs/dec4-typescript-fixture-budget-utf8/check.test.mjs
```

[Node.js 公式ドキュメント](https://nodejs.org/api/buffer.html#static-method-bufferbytelengthstring-encoding)
