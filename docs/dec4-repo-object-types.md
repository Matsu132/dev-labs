# Gitの保存オブジェクトの種類だけを確認する

保存された参照をレビューするとき、コミットは履歴、treeはファイル一覧の構造、blobはファイルのバイト列です。種類が分かれば内容を出力せずに確認できます。

BashとGitで動く合成例です。対象は一時リポジトリだけです。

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
printf 'fixture content\n' >sample.txt
git add -- sample.txt
git commit -qm 'Record fixture'
test "$(git cat-file -t HEAD)" = commit
test "$(git cat-file -t 'HEAD^{tree}')" = tree
test "$(git cat-file -t 'HEAD:sample.txt')" = blob
if git cat-file -t 'HEAD:missing.txt' >/dev/null 2>&1; then
  echo 'Expected nonexistent object to fail' >&2
  exit 1
fi
```

`-t` は種類だけを返します。`HEAD:sample.txt` はコミットに保存した版で、作業ツリーの同名ファイルではありません。存在を確認できなければ内容を推測しません。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-cat-file)。
