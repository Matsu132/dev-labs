# TypeScript SDK v2で低レベルMCPハンドラーの引数位置を見直す

型を位置で抜き出すv1用ヘルパーは、v2で標準メソッドと独自メソッドのオーバーロードが分かれると、ハンドラーではなくスキーマ引数を拾い得る。

prompts/get・resources/readの標準ケースと、無害な独自の固定プレビュー名を合成し、登録時の引数位置・ハンドラーが受け取るデータ・SDKの型を明示する。標準パスに独自検証を重ねない。

標準の `prompts/get` と `resources/read` はメソッド名とハンドラーで登録する形です。SDKが解釈した要求オブジェクトを受け取る位置と、合成の独自メソッドで指定したパラメータを直接受け取る形を対照します。オーバーロードを機械的に添字で参照すると2番目がスキーマになる場合があるので、SDKが公開するメソッド型や自分の型を名前で記録します。

[合成対照表](cases.json) は静的な期待値資料です。実行や通信は行いません。

[一次資料](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/skills/mcp-typescript-sdk-upgrade-to-v2/references/protocol-ctx.md)（2026-12-04確認）。
