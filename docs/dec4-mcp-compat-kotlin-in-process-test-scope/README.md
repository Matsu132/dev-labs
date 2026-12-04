# Kotlin MCPのインメモリ契約確認を実transport確認と区別する

通信なしのテスト通過を根拠に実HTTPやstdioまで確認済みと報告すると、移行の確認範囲を誤る。

公式testingモジュールとネットワーク・stdioの検証範囲を合成観測表で分け、確認済みと未観測を明示する。

公式リリースで紹介される testing モジュールは、`TestClientTransport` / `TestServerTransport` を使うインプロセスのチャネルを提供します。契約や戻り値を確認する計画と、実HTTP・実stdioで確認する計画は観測範囲を分けます。表はインメモリテストを実際に走らせた報告でもありません。

[合成対照表](cases.json) は静的な期待値資料です。実際にSDKやtransportは動かしていません。

[一次資料](https://github.com/modelcontextprotocol/kotlin-sdk/releases)（2026-12-04確認）。
