# Gitの文書をHEAD・インデックス・作業中の3版に分けて読む

同じパスでも、コミットに保存された版、次のコミット候補、手元の作業中の版は互いに異なることがあります。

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
printf 'committed\n' >guide.md
git add -- guide.md
git commit -qm 'Record committed guide'
printf 'staged\n' >guide.md
git add -- guide.md
printf 'worktree\n' >guide.md
test "$(git show 'HEAD:guide.md')" = committed
test "$(git show ':0:guide.md')" = staged
test "$(cat guide.md)" = worktree
```

`:0:` は通常のインデックス項目です。この例では競合時のステージ1〜3は扱いません。読み分けのためにファイルやインデックスを復元する必要はありません。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/gitrevisions)。
