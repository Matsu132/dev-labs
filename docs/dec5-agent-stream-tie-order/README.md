# ストリーム一覧の同時刻行を保存記録で比べる

[Cloudflare Agents SDK 0.35.0](https://github.com/cloudflare/agents/releases/tag/agents%400.35.0)（2026-12-04 UTC）の [修正PR #3062](https://github.com/cloudflare/agents/pull/3062) は、`Streams.list` の作成時刻が同じ行を、ID順ではなく新しい挿入から並べる変更を記載しています。ここではこの版の規則を、時刻・タグ・挿入順位を記録した合成一覧で確認します。MCP一般の仕様ではありません。

たとえば、同時刻に `z-older` の後から `a-newer` を挿入したなら、同時刻内では `a-newer` が先です。対象タグの行を先に選び、時刻が新しい順、同時刻なら挿入が新しい順に並べてから、件数制限を適用します。

[合成入力](cases.json) の行は `[ID, タグ, 作成時刻ms, 挿入順位]` です。対象タグの同時刻の組に順位の欠落や重複があれば、合成例は順序未観測 (`null`) と返し、IDや配列に入っていた順番で補いません。空の結果 (`[]`) とは区別します。これは保存記録を読むときの扱いであり、Cloudflare SDKが `null` を返すという意味ではありません。

```sh
node --test docs/dec5-agent-stream-tie-order/check.test.mjs
```

SDKやデータベースを起動せず、実際の履歴収集・通信・デプロイは行いません。
