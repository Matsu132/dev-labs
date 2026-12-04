# 翻訳する説明文と翻訳しない識別子を分ける

出力テンプレートの各欄に役割を付けます。画面の説明は依頼言語に合わせ、次の手順で使うIDやオプション名は原文の値を保持します。言語が未対応なら、無言で変えずに対応言語を示します。

架空の `label-demo` と `--paper-size` は英語でも日本語でも同一です。カードの表示名は `用紙サイズ` / `Paper size` を使い分けます。ここではW3Cの翻訳可否を区別する考え方だけを応用し、ITS対応を主張しません。

[合成フィクスチャ](fixture.json)。ローカル検証: `node --test docs/dec4-agent-skill-literal-translation/fixture.test.mjs`。追加依存、外部通信、実アカウントなし。

一次資料: [公式資料](https://www.w3.org/TR/its20/#trans-datacat)。
