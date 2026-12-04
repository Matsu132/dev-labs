# 文言の出現数が変わったGitコミットを探す

`git log -S` は指定文字列の出現数がパッチで変わったコミットを探します。現在版を検索する `git grep` とは違い、過去の追加と削除をたどれます。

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
printf 'untouched\n' >guide.md
git add -- guide.md
git commit -qm 'Base'
printf 'synthetic-phrase\n' >>guide.md
git commit -qam 'Introduce phrase'
printf 'other note\n' >>guide.md
git commit -qam 'Add unrelated note'
printf 'untouched\nother note\n' >guide.md
git commit -qam 'Remove phrase'
actual=$(git log --format=%s -S 'synthetic-phrase' -- guide.md)
expected=$(printf '%s\n' 'Remove phrase' 'Introduce phrase')
test "$actual" = "$expected"
printf '%s\n' "$actual"
```

途中の文書変更は対象文字列の出現数を変えないので表示されません。`-S` はすべての編集履歴を列挙する機能ではありません。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-log)。
