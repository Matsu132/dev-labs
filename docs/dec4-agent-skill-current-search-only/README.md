# 先に開始して遅く終わった結果を表示に反映しない

利用者がA条件の直後にB条件を選んだ場合、結果の到着順ではなく現行のリクエストIDを見ます。遅いA結果は破棄しても検査失敗ではありません。外部通信や待ち時間なしのPromise合成で完了順を操作します。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-current-search-only/fixture.test.mjs`。

一次資料: [公式資料](https://tc39.es/ecma262/#sec-promise-objects)。
