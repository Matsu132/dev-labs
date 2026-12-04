# Gitコミットを書き換えずローカル注記を確認する

コミットの本文を変更せず、ローカルの合成メモを別のnotes refに置けます。メモがあることと、コミット本文に含まれることは別です。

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
printf 'fixture\n' >guide.md
git add -- guide.md
git commit -qm 'Record fixture'
before=$(git rev-parse HEAD)
git notes --ref=refs/notes/fixture add -m 'Synthetic verification note' HEAD
test "$(git notes --ref=refs/notes/fixture show HEAD)" = 'Synthetic verification note'
test "$(git rev-parse HEAD)" = "$before"
test "$(git show -s --format=%s HEAD)" = 'Record fixture'
```

この例のHEADと件名は変わりません。補足は独立したローカルrefにあり、他の利用者に自動で見えるとは限りません。外部への共有や公開は行いません。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-notes)。
