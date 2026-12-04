# Git差分の終了コードで合成成果物の一致を確認する

固定出力の再生成で追跡対象が変わったかは、`git diff --exit-code` の終了コードで区別できます。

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
printf 'version one\n' >built.txt
git add -- built.txt
git commit -qm 'Record output'
printf 'version one\n' >built.txt
git diff --exit-code -- built.txt
printf 'version two\n' >built.txt
status=0
git diff --exit-code -- built.txt || status=$?
test "$status" -eq 1
git add -- built.txt
git diff --exit-code -- built.txt
staged=0
git diff --cached --exit-code -- built.txt || staged=$?
test "$staged" -eq 1
```

0は対象範囲に差異なし、1は差異ありです。この例は固定文字を書くだけで、実際の生成処理は起動しません。既定チェックでは未追跡ファイルやステージ済み差分は検査対象に含まれません。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-diff)。
