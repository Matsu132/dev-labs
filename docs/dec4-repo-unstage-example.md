# 作業ツリーを残したままステージ対象を見直す

`git restore --staged` はステージ内容を見直すための操作です。この例では作業ツリーの書き直しをしません。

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
printf 'base\n' >story.txt
git add -- story.txt
git commit -qm 'Fixture base'
printf 'edited\n' >story.txt
git add -- story.txt
test "$(git diff --cached --name-only)" = 'story.txt'
git restore --staged -- story.txt
test -z "$(git diff --cached --name-only)"
test "$(git diff --name-only)" = 'story.txt'
test "$(cat story.txt)" = 'edited'
```

ステージ対象から外れた後も、編集内容は作業ツリーに残ります。`--staged` と作業ツリーも対象にする選択肢は別物です。未マージ状態や初回コミット前には、この例をそのまま適用しません。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-restore)。
