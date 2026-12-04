# RMCP 2.xでAnnotatedラッパーの廃止と注釈欄の保存を切り分ける

RMCP 2.xでは Annotated とRaw型の組合せから、各コンテンツ型のインラインのannotationsへ移る。注釈を使っていた呼び出しは `with_annotations` を検討し、未指定のときは省略のまま扱う。保存されたpriorityをホストの強制順序と見なさない。

[合成の比較表](cases.json) は静的な説明資料。Rust SDKは起動しません。

[公式RMCP 2.x移行ガイド](https://github.com/modelcontextprotocol/rust-sdk/discussions/926)（2026-12-04確認）。
