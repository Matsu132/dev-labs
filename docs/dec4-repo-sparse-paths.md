# 部分展開で見えないGit追跡ファイルを確認する

部分展開は作業ツリーに出すパスを選びます。ファイルが見えないことは、コミットから削除されたことを意味しません。

BashとGitで動く合成例です。作業は一時リポジトリ内に限定します。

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
mkdir handbook examples
printf 'guide\n' >handbook/sample.md
printf 'example\n' >examples/sample.md
git add -- .
git commit -qm 'Record both directories'
git sparse-checkout set --cone handbook
test -f handbook/sample.md
test ! -e examples/sample.md
test "$(git ls-files -- examples/sample.md)" = 'examples/sample.md'
test -z "$(git status --porcelain=v1)"
```

`examples/sample.md` は作業ツリーにありませんが、インデックス上は追跡されています。`--cone` はフォルダー単位の選択です。履歴、無視ルール、ファイル削除を調べる場合はそれぞれ別の確認が必要です。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-sparse-checkout)。
