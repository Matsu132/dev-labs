# Git差分の件数でバイナリの不明値を扱う

`--numstat` は追加行と削除行を数値で表しますが、バイナリでは数値の代わりにハイフンが表示されます。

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
printf 'old\n' >note.txt
printf '\000old' >sample.bin
git add -- .
git commit -qm 'Record fixture'
printf 'new\n' >note.txt
printf '\000new' >sample.bin
actual=$(git diff --numstat -- note.txt sample.bin)
expected=$(printf '1\t1\tnote.txt\n-\t-\tsample.bin')
test "$actual" = "$expected"
printf '%s\n' "$actual"
```

`-` は行数を報告しないという意味で、ファイル変更がなかったわけではありません。機械処理で特殊な名前や改名を扱う場合は、`-z` の別形式を読み取ります。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-diff)。
