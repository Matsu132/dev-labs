# 合成マージの可否を作業ツリー外で確認する

現時点のブランチを切り替えたり作業ファイルを編集したりせず、2つの枝をマージした場合の競合候補を確認します。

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
git commit -qm 'Fixture base'
base=$(git rev-parse HEAD)
git switch -qc left
printf 'left\n' >guide.md
git commit -qam 'Change left'
git switch -qc right "$base"
printf 'right addition\n' >extra.md
git add -- extra.md
git commit -qm 'Distinct change'
git switch -qc conflicts "$base"
printf 'right same line\n' >guide.md
git commit -qam 'Overlapping change'
before=$(git rev-parse HEAD)
git merge-tree --write-tree left right >/dev/null
status=0
git merge-tree --write-tree left conflicts >/dev/null || status=$?
test "$status" = 1
test "$(git rev-parse HEAD)" = "$before"
test -z "$(git status --porcelain=v1)"
test "$(cat guide.md)" = 'right same line'
```

`--write-tree` はローカルのオブジェクトを作り得ますが、作業ツリー・インデックスを更新する通常のマージはしません。この例は競合の終了状態を確認するだけです。マージ可能でも内容が正しいとは限りません。

一次資料: [公式マニュアル](https://git-scm.com/docs/git-merge-tree)。
