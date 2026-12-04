# Python MCP SDK移行時にサーバーの表示バージョンをSDK版から切り離す

Python SDK公式移行ガイドによると、v1では明示しないサーバー版にSDK版が使われたが、v2では空文字になる。サーバー自身の版を表示したいときは `version` を明示して、ライブラリ版やプロトコル版と別の欄として扱う。表示欄の空文字だけではプロトコル対応を判定できない。

[保存済みの合成対照表](cases.json) は説明用です。SDK・通信は実行しておらず、ホストへの接続も不要です。

[公式Python SDK移行ガイド](https://py.sdk.modelcontextprotocol.io/migration/)（2026-12-04確認）。
