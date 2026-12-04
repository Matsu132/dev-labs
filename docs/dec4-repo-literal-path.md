# Gitで角括弧入りのパスを文字通り選ぶ

シェルで引用してもGitのpathspecは別に評価されます。パターンとしてではなく正確なファイル名として選ぶ場合はliteralを指定します。

BashとGitで動く合成例です。作業は一時リポジトリ内に限ります。

```bash
set -eu
demo=$(mktemp -d)
trap 'rm -rf -- "$demo"' EXIT
git init -q -b sample "$demo"
cd "$demo"
git config user.name 'Fixture Contributor'
git config user.email 'fixture@example.invalid'
git config core.autocrlf false
git config commit.gpgsign false
mkdir docs
printf 'base\n' >'docs/[example].md'
printf 'base\n' >docs/e.md
git add -- .
git commit -qm 'Record fixture paths'
printf 'update\n' >'docs/[example].md'
printf 'update\n' >docs/e.md
test "$(git diff --name-only -- 'docs/[example].md')" = "$(printf 'docs/[example].md\ndocs/e.md')"
test "$(git diff --name-only -- ':(literal)docs/[example].md')" = 'docs/[example].md'
```

既定の例ではリテラル一致とパターン一致の両方が出ます。`--` は参照・オプションとパスを分けますが、pathspecのパターン解釈までは無効にしません。空白や記号を含む引数は引き続きシェルでも引用します。

一次資料: [公式マニュアル](https://git-scm.com/docs/gitglossary)。
