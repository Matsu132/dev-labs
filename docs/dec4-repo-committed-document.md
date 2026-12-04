# Gitの指定版から文書を読む

作業中の文書ではなく、指定したコミットに含まれる内容だけを確認するときは `git show <revision>:<path>` を使います。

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
mkdir docs
printf 'Released wording\n' >'docs/sample guide.md'
git add -- 'docs/sample guide.md'
git commit -qm 'Record released guide'
printf 'Worktree draft\n' >'docs/sample guide.md'
test "$(git show 'HEAD:docs/sample guide.md')" = 'Released wording'
test "$(cat 'docs/sample guide.md')" = 'Worktree draft'
if git show 'HEAD:docs/missing.md' >/dev/null 2>&1; then
  echo 'Expected a missing path at HEAD' >&2
  exit 1
fi
```

`revision:path` 全体を1つの引数にします。指定版でパスがない場合は失敗します。ファイルの差し替えやチェックアウトは不要です。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-show)。
