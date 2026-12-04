# 同点の結果行に明示的な順序を決める

順位に同点があれば、合成例では保存済みIDを第2キーにします。入力順だけを頼りにした並べ替えと違い、同じ結果の行順を再現できます。利用者が指定した順序に意味がある場合は、この規則で上書きしません。

[合成例](fixture.json)。検証: `node --test docs/dec4-agent-skill-deterministic-tied-results/fixture.test.mjs`。

一次資料: [公式資料](https://tc39.es/ecma262/#sec-array.prototype.sort)。
