# RMCP 2.xでプロンプトのRoleとContentBlockへの移行を保存形式と分ける

RMCP 2.xは `PromptMessageRole` を共有の `Role` に、`PromptMessageContent` を `ContentBlock` に移す。型名の差分と、role/userやcontent/textの保存値の差分を別々に確認する。例は1件のテキストだけで、他のコンテンツ種類がすべて同一と主張しない。

[合成の比較表](cases.json) は静的な説明資料。Rust SDKは起動しません。

[公式RMCP 2.x移行ガイド](https://github.com/modelcontextprotocol/rust-sdk/discussions/926)（2026-12-04確認）。
