# 文書の変更語をGitの単語差分で読む

行のほとんどが同じときは、単語差分で変更語だけを確認できます。コードや整形だけの変更では行単位の差分も読みます。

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
printf 'A short blue sentence.\n' >guide.md
git add -- guide.md
git commit -qm 'Fixture base'
printf 'A short green sentence.\n' >guide.md
report=$(git diff --no-color --word-diff=porcelain -- guide.md)
printf '%s\n' "$report" | grep -Fx -- '-blue'
printf '%s\n' "$report" | grep -Fx -- '+green'
```

既定の単語区切りで `blue` が削除され、`green` が追加されます。日本語のように空白だけで語が区切れない文や、空白・改行の確認には、既定の単語差分だけに頼りません。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-diff)。
