# 保存済みプロンプトの役割と順序を維持する

`prompts/get` の成功結果には `messages` があり、要素の `role` は `user` または `assistant`。説明用 `description` は一覧の要素や別の発言ではない。保存結果を人が確認するときは `role` と `content` をペアのまま取り出し、元の順序に並べる。

[cases.json](cases.json) は、最初に依頼、次に合成回答例、最後に別の依頼を並べる比較例。期待する役割列は user → assistant → user。本文を連結しただけではこの列を後から確かめられない。ここでは単純なtextに絞り、モデルへの送信やホスト表示を扱わない。

[一次資料](https://modelcontextprotocol.io/specification/2026-07-28/server/prompts)（2026-12-04確認）。
