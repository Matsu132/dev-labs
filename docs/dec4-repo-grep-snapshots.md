# 作業ツリーとGit指定版の文言を別々に探す

修正後の文言を作業ツリーから見つける検索と、変更前の公開文書やレビュー対象版を調べる検索は対象が違います。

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
printf 'Original fixture wording\n' >guide.md
git add -- guide.md
git commit -qm 'Record original guide'
printf 'Revised fixture wording\n' >guide.md
test "$(git grep -F 'Original fixture wording' HEAD -- guide.md)" = 'HEAD:guide.md:Original fixture wording'
test "$(git grep -F 'Revised fixture wording' -- guide.md)" = 'guide.md:Revised fixture wording'
status=0
git grep -F 'Original fixture wording' -- guide.md || status=$?
test "$status" -eq 1
```

`-F` は正規表現ではなく文字列として探します。パスは `--` の後に置きます。例の最終チェックでは一致なしと別の実行エラーを区別しています。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-grep)。
