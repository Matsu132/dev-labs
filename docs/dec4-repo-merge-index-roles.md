# 合成競合でGitインデックスの基点と両側を見分ける

通常のstage 0に対し、競合したパスには基点、こちら、相手の版が段階別に記録されることがあります。

BashとGitで動く合成例です。作業は一時リポジトリに限ります。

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
printf 'base\n' >sample.txt
git add -- sample.txt
git commit -qm 'Fixture base'
git switch -qc other
printf 'other\n' >sample.txt
git commit -qam 'Change other side'
git switch -q sample
printf 'here\n' >sample.txt
git commit -qam 'Change current side'
if git -c rerere.enabled=false merge --no-edit other >/dev/null 2>&1; then
  echo 'Expected a conflict in the synthetic fixture' >&2
  exit 1
fi
test "$(git ls-files --unmerged -- sample.txt | awk '{print $3}')" = "$(printf '1\n2\n3')"
test "$(git show ':1:sample.txt')" = base
test "$(git show ':2:sample.txt')" = here
test "$(git show ':3:sample.txt')" = other
```

ここではstage 1が基点、2がマージ前のカレントブランチ、3が取り込む側です。合成の通常マージ例であり、追加・削除や他の操作では3段階がすべて存在するとは限りません。解決・コミットはしません。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-ls-files)。
