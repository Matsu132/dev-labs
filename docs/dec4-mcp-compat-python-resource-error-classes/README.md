# Python MCP SDK v2でリソース不在とテンプレート処理失敗の例外を切り分ける

旧ValueErrorキャッチを残すと、リソース不在と明示的な処理失敗を分岐できない。親クラスの捕捉順も重要。

保存した合成ステータスでResourceNotFoundErrorとResourceErrorの継承関係、適切な判定順、不明な例外を別欄にする。

`ResourceNotFoundError` は `ResourceError` のサブクラスなので、不在を別に記録するには先に具体型を見ます。テンプレート処理の失敗は親型のケースとして分けます。旧 `ValueError` の捕捉だけで成功や失敗を判定せず、例外型が保存されていなければ不明にします。プロトコルコードへの全般的な変換規則は規定しません。

[合成対照表](cases.json) は静的な期待値資料です。実行や通信は行いません。

[一次資料](https://py.sdk.modelcontextprotocol.io/migration/)（2026-12-04確認）。
