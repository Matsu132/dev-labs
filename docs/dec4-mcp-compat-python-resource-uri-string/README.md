# Python MCP SDK v2でリソースURIをAnyUrlオブジェクトとみなさない

Python SDK v2のリソース関連 `uri` は `AnyUrl` ではなく `str`。v1で成立していた `.scheme` などの属性参照は直接移せない。URIの文字列を保存してから、スキームが必要な場合のみ別処理として解析する。相対値の表は型が許容することだけを示し、解決先やホストの受入れは示さない。

[保存済みの合成対照表](cases.json) は説明用です。SDK・通信は実行しておらず、ホストへの接続も不要です。

[公式Python SDK移行ガイド](https://py.sdk.modelcontextprotocol.io/migration/)（2026-12-04確認）。
