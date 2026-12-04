# 固定カテゴリのリンクだけでカタログ用途を共有する

[ローカルの合成カタログ](catalog.html)は、`catalog`、`result`、`behavior`だけを `category` の固定値として扱います。未指定・認識外・多重指定は全件を表示し、解除はクエリを消します。入力語句、閲覧情報、任意のユーザー値の転送や保存はしません。

HTMLの初期状態ではカードは全部表示されます。JavaScriptが有効な場合だけ、固定値で一致するカード以外を非表示にします。

[WHATWG URL Standard](https://url.spec.whatwg.org/#urlsearchparams)と[現行Pagesソース](https://github.com/Matsu132/dev-labs/blob/gh-pages/docs/index.html)。テストは保存HTMLと同梱JSを、ローカルのDOM相当の合成記録で確認します。`node --test docs/dec4-agent-skill-catalog-category-filter/fixture.test.mjs`。

これはローカル試作です。公開中のPages、実アカウント、ネットワーク接続は変更しません。
