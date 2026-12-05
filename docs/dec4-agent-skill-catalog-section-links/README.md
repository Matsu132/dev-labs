# 既存5セクションへ直接移動するローカル案内

[合成カタログ](catalog.html)には、現行の `start`、`updates`、`packages`、`skills`、`workflow-guides` と本文へのスキップリンクを残しました。ナビゲーションのリンク先は各見出し自身で、見出しを `tabindex="-1"` のフラグメント対象にします。通常のTab順には見出しを追加しません。

キーボードではTabでリンクを選び、Enterで対応する見出しに移動します。静的テストは各リンク、見出し対象、固定セクションIDを確認します。この作業環境ではブラウザー実機のキーボード検証は未実施です。開ける環境では各リンクをTabで選び、Enter後にフラグメントと見出し位置を確認してください。読み上げ支援や他ブラウザーへの適合を主張しません。

[W3C WAI](https://www.w3.org/WAI/tutorials/page-structure/regions/)と[現行Pagesソース](https://github.com/Matsu132/dev-labs/blob/gh-pages/docs/index.html)。検証: `node --test docs/dec4-agent-skill-catalog-section-links/fixture.test.mjs`。

これはローカル試作です。公開中のPages、実アカウント、ネットワーク接続は変更しません。
