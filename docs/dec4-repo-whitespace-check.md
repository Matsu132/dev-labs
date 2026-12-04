# 作業中とステージ済みの空白エラーを分ける

`git diff --check` は作業ツリーとインデックス、`git diff --cached --check` はインデックスと HEAD の間を確認します。両方が通っても、差分がないのか空白違反がないのかは区別できません。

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
git config core.whitespace trailing-space
printf 'hello\n' >story.txt
git add -- story.txt
git commit -qm 'Start example'
printf 'stage %s\n' ' ' >story.txt
git add -- story.txt
printf 'worktree clean\n' >story.txt
git diff --check
if git diff --cached --check; then
  echo 'Expected the staged-only check to fail' >&2
  exit 1
fi
git add -- story.txt
git diff --check
git diff --cached --check
```

最初だけステージ済み差分で行末空白が報告され、修正を再ステージすると両方通ります。この検査は差分が対象で、追跡外ファイルやリポジトリ全体の整形検査ではありません。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-diff)。
