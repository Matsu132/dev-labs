# 大文字小文字だけ変更したGitパスを確認する

作業ツリー上の見た目だけでなく、ステージされたパスの綴りを確認します。異なる一時名を挟むと、大小文字を区別しない作業ツリーでも意図を表現しやすくなります。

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
printf 'fixture\n' >Readme.md
git add -- Readme.md
git commit -qm 'Record fixture'
test ! -e rename-fixture.tmp
git mv -- Readme.md rename-fixture.tmp
git mv -- rename-fixture.tmp README.md
test "$(git ls-files)" = 'README.md'
test "$(git diff --cached --name-status -M100%)" = "$(printf 'R100\tReadme.md\tREADME.md')"
```

一時名は最終的なインデックスに残らず、最終パスだけが現れます。改名状態は類似度による表示で、ファイル名の存在確認とは別です。合成例を実行したのはLinuxで、個々のファイルシステムの動作保証ではありません。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-mv)。
