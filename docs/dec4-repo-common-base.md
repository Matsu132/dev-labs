# Gitの共通祖先をPR差分の起点とする

比較先ブランチも進んでいる場合、先端同士の比較と、共通祖先から作業ブランチまでの比較とで表示が変わります。

Bash と Git を使う合成例です。ブロック内の一時リポジトリだけを操作します。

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
printf 'base\n' >shared.txt
git add -- shared.txt
git commit -qm 'Fixture base'
expected=$(git rev-parse HEAD)
git branch feature
printf 'main only\n' >base-only.txt
git add -- base-only.txt
git commit -qm 'Update base branch'
git switch -q feature
printf 'feature only\n' >feature-only.txt
git add -- feature-only.txt
git commit -qm 'Update feature branch'
base=$(git merge-base sample feature)
test "$base" = "$expected"
test "$(git diff --name-only "$base" feature)" = 'feature-only.txt'
git diff --name-only sample feature | grep -Fx 'base-only.txt'
```

単一の共通祖先が明確な合成例です。先端比較には比較先だけのファイルも現れる一方、基点比較は作業枝の追加だけを表示します。複数の最良共通祖先があり得る履歴では、単純に1件と決めず根拠を確認します。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-merge-base)。
