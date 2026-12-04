# コミット本文と末尾トレーラーを区別する

説明本文に `Reviewed-by:` のような文字列があっても、それだけでトレーラーにはなりません。次は架空のテキストだけを標準入力へ渡します。

次のブロックは Bash と Git がある環境で、合成データだけを使います。

```bash
set -eu
actual=$(
  git interpret-trailers --parse <<'MESSAGE'
Explain the contribution

Reviewed-by: mentioned in a paragraph
This was only an example in the body.

Reviewed-by: Example Reviewer
Refs: EXAMPLE-42
MESSAGE
)
expected=$(printf '%s\n' 'Reviewed-by: Example Reviewer' 'Refs: EXAMPLE-42')
test "$actual" = "$expected"
printf '%s\n' "$actual"
```

末尾の空行で分離されたブロックから2行だけが返ります。実際の抽出規則は `git interpret-trailers` に任せ、本文に対する単純な検索で代替しません。実際の署名、貢献者ID、コミット履歴は扱いません。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-interpret-trailers)。
