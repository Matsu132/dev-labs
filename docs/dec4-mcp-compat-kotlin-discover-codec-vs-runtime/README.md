# Kotlin MCP SDK 0.16で実験的Discovery型の存在を実行対応と判定しない

DiscoverRequestやRequestMetaの型が使えることを根拠に、実クライアント・サーバーが新方式で動くと言い切りやすい。

0.16.0の公開リリースノートの範囲で型・コーデックとclient/server実装を別欄にし、保存済みJSONの読解だけのケースを対照する。

0.16のリリース記録で、実験的な `DiscoverRequest`、`DiscoverResult`、`RequestMeta` などの型・コーデック提供と、SDKクライアントやサーバーで利用しているかは分かれています。保存データを型に合わせて説明できても、動作確認済みと表示しません。対象の版から後のリリースへ推定を広げません。

[合成対照表](cases.json) は静的な期待値資料です。実行や通信は行いません。

[一次資料](https://github.com/modelcontextprotocol/kotlin-sdk/releases)（2026-12-04確認）。
