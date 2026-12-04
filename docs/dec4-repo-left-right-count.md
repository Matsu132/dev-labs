# Gitの左右にだけあるコミット件数を確認する

分岐後に左右で変更が進むと、左右の専有コミット数は違います。`A...B` の左と右を分けて数えます。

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
printf 'base\n' >guide.md
git add -- guide.md
git commit -qm 'Common ancestor'
base=$(git rev-parse HEAD)
git switch -qc left
git commit --allow-empty -qm 'Left only'
git switch -qc right "$base"
git commit --allow-empty -qm 'Right one'
git commit --allow-empty -qm 'Right two'
test "$(git rev-list --left-right --count left...right)" = "$(printf '1\t2')"
test "$(git rev-list --left-right --count right...left)" = "$(printf '2\t1')"
```

左と右の順番を逆にすると数も逆になります。共通祖先は両方の数から除かれます。現時点で指定したローカルrefのコミット数であり、パッチ内容の同等性や最新のリモート状態は確認していません。

一次資料: [公式マニュアル](https://git-scm.com/docs/git-rev-list)。
