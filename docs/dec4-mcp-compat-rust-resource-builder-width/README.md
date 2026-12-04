# RMCP 2.xでResourceのビルダー化とsizeのu64拡張を扱う

RMCP 2.xのResourceは下流crateでのstructリテラルを前提にせず、`Resource::new` とビルダーを使用する。`size` はu32からu64になった。パーサーや中間DTOで不要な狭い型に変えず、移行差分とサイズの測定は別扱いにする。

[合成の比較表](cases.json) は静的な説明資料。Rust SDKは起動しません。

[公式RMCP 2.x移行ガイド](https://github.com/modelcontextprotocol/rust-sdk/discussions/926)（2026-12-04確認）。
