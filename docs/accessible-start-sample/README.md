# 目的から始める：ローカル検証サンプル

保存したMCPの例を試したい人と、作業に合うAgent Skillを選びたい人が、表示上のカード名を知っていなくても最初の一歩へ進めるかを試す静的サンプルです。GitHub Pagesや公開設定は変更しません。実際の参照先は [MCP入門](../mcp-first-run/README.md) と [Agent Skill一覧](../../skills/README.md) です。サンプルのリンクはともに短いローカル案内に留まり、ネットワークやJavaScriptを必要としません。

## 確認手順

1. ローカルの `index.html` をブラウザで開き、マウスを使わずに新しいページ先頭から Tab を押します。最初に「保存例を使ったMCP入門を開く」、次に「作業別のAgent Skill一覧を開く」がフォーカスされ、表示上も枠で分かることを確かめます。
2. 各リンクを Enter で開きます。リンク名と一致する目的の見出しがあり、実際のガイドを読みに行く最初の一歩が分かることを確認します。各ローカル案内では Tab と Enter で元に戻れます。
3. ブラウザのレスポンシブモードでビューポートを **320 CSS px** にします。入口、両案内、戻るリンクが読めて、横スクロールなしで手順1・2を完了できることを確認します。
4. ローカルの確認用コピーで `sample.css` を無効にするか、開発者ツールで stylesheet リンクを削除します。ページのタイトル、`h1 → h2 → h3` の入口見出し順、説明の後に明示的なテキストリンクが続くこと、Tab と Enter で両方の案内を開いて戻れることを確かめます。説明とリンクの意味は色やカード位置に依存しません。

構造のみなら、Node.jsで `node --test docs/accessible-start-sample/sample.test.mjs` を実行できます。このテストはブラウザでの操作や表示の確認を置き換えません。

確認対象はこの3ページの導線です。公開サイト全体やスクリーンリーダーでの適合性を保証するものではありません。

参照：[リンクの目的](https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-in-context)、[キーボード操作](https://www.w3.org/WAI/WCAG22/Understanding/keyboard)、[リフロー](https://www.w3.org/WAI/WCAG22/Understanding/reflow)。
