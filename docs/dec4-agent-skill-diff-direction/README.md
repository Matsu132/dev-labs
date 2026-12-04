# 基準と比較先を入れ替えると追加・削除が変わる

架空の保存一覧AとBの比較で、どちらが基準かを残します。AにだけあるものとBにだけあるものを区別し、逆向きの比較では追加と削除が反転します。Gitや実コードは変更せず、既存の比較結果を読むための例です。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-diff-direction/fixture.test.mjs`。

一次資料: [公式資料](https://git-scm.com/docs/git-diff)。
