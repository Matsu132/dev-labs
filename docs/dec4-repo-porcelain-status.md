# Git状態一覧のX/Y列を読む

短い状態表示の1文字目はインデックス、2文字目は作業ツリーの状態です。`--porcelain=v1` なら設定に左右されにくい形式で確認できます。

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
printf 'one\n' >tracked.txt
git add -- tracked.txt
git commit -qm 'Fixture base'
printf 'two\n' >tracked.txt
git add -- tracked.txt
printf 'three\n' >tracked.txt
printf 'new\n' >added.txt
git add -- added.txt
printf 'draft\n' >untracked.txt
actual=$(git status --porcelain=v1)
printf '%s\n' "$actual"
printf '%s\n' "$actual" | grep -Fx 'MM tracked.txt'
printf '%s\n' "$actual" | grep -Fx 'A  added.txt'
printf '%s\n' "$actual" | grep -Fx '?? untracked.txt'
```

`MM` は両方に変更、`A ` はステージ済み追加、`??` は未追跡です。マージ競合ではX/Yの意味が別なので通常変更と混ぜません。機械処理する場合は `-z` とパスの扱いも確認します。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-status)。
