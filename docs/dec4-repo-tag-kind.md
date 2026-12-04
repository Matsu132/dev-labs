# ローカルの軽量タグと注釈付きタグを区別する

軽量タグは参照であり、注釈付きタグはメッセージなどを保持する別なタグオブジェクトです。同じコミットを指すことと、タグ自体が同種であることは別です。

BashとGitで動く合成例です。対象は一時リポジトリだけです。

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
printf 'fixture\n' >sample.txt
git add -- sample.txt
git commit -qm 'Record fixture'
git -c tag.gpgSign=false tag fixture-light
git -c tag.gpgSign=false tag -a -m 'Synthetic annotation' fixture-annotated
test "$(git cat-file -t refs/tags/fixture-light)" = commit
test "$(git cat-file -t refs/tags/fixture-annotated)" = tag
test "$(git rev-parse 'refs/tags/fixture-light^{commit}')" = "$(git rev-parse 'refs/tags/fixture-annotated^{commit}')"
```

`^{commit}` はコミットまで辿った結果です。本番のタグ作成・署名・公開は含みません。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-tag)。
