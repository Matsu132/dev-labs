# C# MCPの読取・プロンプト中断を保存したtransport種別と分けずに記録する

利用者が中断した観測を「処理エラー」とだけ記録すると、輸送方式に由来する停止を切り分けにくい。

合成のstateless HTTP、legacy SSE、stdioで、中断元の記録欄と不明時の留保を区別する。

stateless HTTPではリクエストに紐づく `RequestAborted`、legacy SSEではGETストリームとアプリ終了、stdioでは実行トークンや入力終端が文書化された区分です。中断理由が記録されていなければ、transport種別だけでどのイベントかを断定しません。stateful Streamable HTTPと、アプリ独自停止ポリシーはこの表から外します。

[合成対照表](cases.json) は期待値資料です。実接続、切断試験、負荷、リプレイなし。stateful Streamable HTTPは資料内の別条件のため対象外。

[一次資料](https://github.com/modelcontextprotocol/csharp-sdk/blob/main/docs/concepts/stateless/stateless.md#handler-cancellation-tokens)（2026-12-04確認）。
