# 改名された文書のGit履歴をたどる

改名後のパスの履歴だけでは、旧パスにあった説明を見落とす場合があります。単一ファイルを調べるときは `git log --follow` と比較します。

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
printf 'fixture\n' >old-guide.md
git add -- old-guide.md
git commit -qm 'Write guide'
git mv -- old-guide.md new-guide.md
git commit -qm 'Rename guide'
test "$(git log --format=%s -- new-guide.md)" = 'Rename guide'
test "$(git log --follow --format=%s -- new-guide.md)" = "$(printf 'Rename guide\nWrite guide')"
```

合成の完全一致改名では元のコミットまで辿れます。`--follow` は単一パスが対象で、ファイルの類似度や複雑な履歴によって連続する履歴を必ず辿れるとは限りません。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-log)。
