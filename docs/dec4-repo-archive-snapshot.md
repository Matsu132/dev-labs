# Gitの保存済み版から作るアーカイブを確認する

アーカイブに入る内容の版と先頭フォルダーを、公開せずに確認します。この例ではtarの一覧と標準出力へのメンバー読み出しを使います。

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
printf 'committed\n' >guide.md
git add -- guide.md
git commit -qm 'Record fixture'
printf 'worktree\n' >guide.md
printf 'not tracked\n' >draft.md
git archive --format=tar --prefix=sample/ HEAD >sample.tar
test "$(tar -tf sample.tar)" = "$(printf 'sample/\nsample/guide.md')"
test "$(tar -xOf sample.tar sample/guide.md)" = committed
test "$(cat guide.md)" = worktree
```

prefix付き一覧に保存済みのファイルだけが現れます。`-xOf` はこの合成メンバーを標準出力へ読み、ファイルを展開しません。アーカイブの配布や署名は行いません。

一次資料: [公式マニュアル](https://git-scm.com/docs/git-archive)。
