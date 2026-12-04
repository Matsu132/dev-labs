# RubyとGoのMCP SDKでBase64化の担当が違う点を移行前に照合する

GoのBlob入力からRubyに移植すると、同じ最終JSONでも事前に符号化する担当の違いを見落とせる。

両SDKの公式例を根拠に同じ人工の2バイトの保存wire値を作り、RubyのBlobContents入力とGoのBlob入力の違いを示す。

同じ人工の `[65, 66]` から `QUI=` という保存ワイヤー値を得る場合、Goの `Blob` は元バイトを入力にし、Ruby公式サンプルの `BlobContents` の `data` はBase64文字列を受け取ります。同じ最終文字列でも入力の責任が違うので、移行メモに変換段階を明記します。

[合成対照表](cases.json) は静的な期待値資料です。実行や通信は行いません。

[一次資料](https://ruby.sdk.modelcontextprotocol.io/server/resources/#reading-binary-resources)（2026-12-04確認）。
