# Gitの作成者日時とコミッター日時を分けて読む

Gitの作成者日時とコミッター日時は別のフィールドです。表示を比較するときは日時だけでなく、どちらのフィールドかとオフセットを残します。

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
printf 'fixture\n' >story.txt
git add -- story.txt
GIT_AUTHOR_DATE='2025-01-01T09:00:00+09:00' \
GIT_COMMITTER_DATE='2025-01-02T03:15:00-05:00' \
  git commit -qm 'Record fixture'
test "$(git show -s --format=%aI HEAD)" = '2025-01-01T09:00:00+09:00'
test "$(git show -s --format=%cI HEAD)" = '2025-01-02T03:15:00-05:00'
git show -s --format='author %aI%ncommitter %cI' HEAD
```

`%aI` と `%cI` はそれぞれISO 8601の厳格形式です。時刻は記録された値で、実際の作業時刻や貢献の証明ではありません。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/pretty-formats)。
