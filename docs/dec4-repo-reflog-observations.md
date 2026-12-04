# 手元のGit移動記録と共有コミット履歴を区別する

HEADのreflogは手元の参照移動を記録します。ブランチを切り替えても、新しいコミットが増えるわけではありません。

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
git config core.logAllRefUpdates true
printf 'fixture\n' >sample.txt
git add -- sample.txt
git commit -qm 'Only commit'
git switch -qc feature
git switch -q sample
test "$(git log --format=%s)" = 'Only commit'
test "$(git reflog --format=%gs -1 HEAD)" = 'checkout: moving from feature to sample'
```

reflogはこの合成環境で観測できたローカル記録で、他のクローンや保持期間の保証ではありません。復旧や履歴書き換えは行いません。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-reflog)。
