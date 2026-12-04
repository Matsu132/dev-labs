# 元ファイルが残るコピーをGit差分で確認する

ファイルが追加として現れる場合でも、明示的なコピー検出で既存ファイルと同じ内容か確認できます。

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
printf 'sample lines\n' >original.md
git add -- original.md
git commit -qm 'Record original'
cp original.md duplicate.md
git add -- duplicate.md
test "$(git diff --cached --name-status --no-renames)" = "$(printf 'A\tduplicate.md')"
test "$(git diff --cached --name-status -C100% --find-copies-harder)" = "$(printf 'C100\toriginal.md\tduplicate.md')"
test -f original.md
```

同内容の合成例では、検出を明示した時だけ `C100` と両パスが現れます。コピー判定はGitの類似度で、作成履歴や著作者の証明ではありません。大きな差分では追加の検出コストがあります。

一次資料: [公式マニュアル](https://git-scm.com/docs/git-diff)。
