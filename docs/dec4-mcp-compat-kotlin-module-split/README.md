# Kotlin MCP SDKで読む側・提供側の依存座標を分ける

公式READMEが挙げる client-only、server-only、umbrella の座標を役割に合わせて見比べる。保存した資料の種類ではなく、そのアプリがどちらのSDK APIを必要とするかで判断する。特定のバージョン選択や導入・動作確認をする表ではない。

[合成の比較表](cases.json) は説明資料で、Gradle、SDK、サーバーは動かしません。

[公式Kotlin SDK資料](https://github.com/modelcontextprotocol/kotlin-sdk)（2026-12-04確認）。
