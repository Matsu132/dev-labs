# 保存したアクセシビリティツリーで子の照合範囲を明示する

同じ期待値を使い、直下に追加した子と、同じ直下の子の中に追加した孫を別々に比較します。

| 合成例 | contain | equal | deep-equal |
| --- | --- | --- | --- |
| 完全に同じ | 一致 | 一致 | 一致 |
| 余分な直下の子 | 一致 | 不一致 | 不一致 |
| 余分な孫 | 一致 | 一致 | 不一致 |

`contain`は指定した子の順序を保持します。`equal`は指示した節点の直下だけを厳密に比較し、下位節点は通常の包含を使います。`deep-equal`は下位にも厳密さを引き継ぎます。合成例は固定の役割・名前・子の比較だけをモデル化し、Playwrightのパーサーや実ブラウザーのアクセシビリティ計測、適合認定は行いません。

[Playwrightの一次資料](https://playwright.dev/docs/aria-snapshots#strict-matching)。検証: `node --test docs/dec4-agent-skill-aria-children-modes/fixture.test.mjs`。

これはローカル試作です。公開中のPages、実アカウント、ネットワーク接続は変更しません。
