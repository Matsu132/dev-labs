# Gitのパッチ列を書き直し前後で比較する

`git range-diff` は2つのコミット範囲のパッチの対応を調べます。先端同士の `git diff` は最終的なファイルの差を見る用途で、途中コミットの対応は説明しません。

Bash と Git がある環境で、次のブロックを一時リポジトリで実行します。既存のリポジトリには操作しません。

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
printf 'first\nsecond\nthird\n' >story.txt
git add -- story.txt
git commit -qm 'Start example'
base=$(git rev-parse HEAD)
git switch -qc before
printf 'FIRST\nsecond\nthird\n' >story.txt
git commit -qam 'Capitalize first'
printf 'FIRST\nSECOND\nthird\n' >story.txt
git commit -qam 'Capitalize second'
git switch -qc after "$base"
printf 'FIRST\nsecond\nthird\n' >story.txt
git commit -qam 'Capitalize first'
printf 'FIRST\nsecond revised\nthird\n' >story.txt
git commit -qam 'Capitalize second'
printf 'extra\n' >extra.txt
git add -- extra.txt
git commit -qm 'Add appendix'
report=$(git range-diff --no-color --creation-factor=100 "$base..before" "$base..after")
printf '%s\n' "$report"
printf '%s\n' "$report" | grep -q ' = '
printf '%s\n' "$report" | grep -q ' ! '
printf '%s\n' "$report" | grep -q ' > '
```

`=` は対応するパッチが同じ、`!` は対応するパッチに変更あり、`>` は新しい範囲にのみあることを示します。マッチングは類似度によるため、実際の作業では `!` の差分も読み、対応を断定しないでください。表示は人向けです。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-range-diff)。
