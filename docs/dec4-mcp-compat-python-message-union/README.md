# Python MCP SDK v2で保存JSON-RPC型のRootModel前提を見直す

v2の `JSONRPCMessage` などはRootModelサブクラスではなくunion型となり、`.root` にアクセスせず具象モデルを扱う。検証も型への `model_validate()` 直呼びではなく、SDK提供のTypeAdapterを使う。合成ファイルは型の対照表と保存された通知形状を併記する。JSONにラッパーを追加する変更ではない。

[保存済みの合成対照表](cases.json) は説明用です。SDK・通信は実行しておらず、ホストへの接続も不要です。

[公式Python SDK移行ガイド](https://py.sdk.modelcontextprotocol.io/migration/)（2026-12-04確認）。
