# Gitパッチは適用前に対象版で検査する

`git apply --check` はパッチを反映せず、現在の対象に適用可能かを確認します。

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
printf 'base text\n' >guide.md
git add -- guide.md
git commit -qm 'Fixture base'
printf 'change text\n' >guide.md
git diff -- guide.md >sample.patch
printf 'base text\n' >guide.md
git apply --check sample.patch
test "$(cat guide.md)" = 'base text'
printf 'different text\n' >guide.md
if git apply --check sample.patch >/dev/null 2>&1; then
  echo 'Expected a different base to reject the patch' >&2
  exit 1
fi
test "$(cat guide.md)" = 'different text'
```

基点の文が一致すると成功し、異なると失敗します。どちらでもファイルの内容は変わりません。これはパッチの機械的な適用可能性であり、変更の品質・動作を保証するものではありません。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-apply)。
