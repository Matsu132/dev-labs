# レビューのブランチURLと固定版URLを区別する

ブランチURLは先端の変更で表示される内容が変わります。レビューで見た版を示すには、ファイルURLの参照位置にコミットIDを置きます。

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
printf 'line one\nline two\nline three\n' >guide.md
git add -- guide.md
git commit -qm 'Record fixture'
sha=$(git rev-parse HEAD)
# Reserved example domain; this is string construction only.
moving='https://example.invalid/sample/repo/blob/main/guide.md#L2-L3'
fixed="https://example.invalid/sample/repo/blob/$sha/guide.md#L2-L3"
case "$fixed" in
  https://example.invalid/sample/repo/blob/"$sha"/guide.md#L2-L3) ;;
  *) exit 1 ;;
esac
test "$moving" != "$fixed"
```

合成URLは形式だけを表し、開きません。実際のGitHubファイル画面では `y` で固定版のURLに切り替えられます。URLの版を固定しても閲覧権限が変わるわけではありません。

一次資料: [公式マニュアル](https://docs.github.com/en/repositories/working-with-files/using-files/getting-permanent-links-to-files)。
