# レビュー差分から削除だけを取り出す

`--diff-filter=D` は削除、`--no-renames` は名前変更の検出を無効にします。そのため移動も削除＋追加に見えます。削除候補を棚卸しする用途で使い、意図的な削除と改名の区別には改名を有効にした別の確認が必要です。

BashとGitを使い、下記を合成データだけで確認できます。通信や外部リポジトリの変更はありません。

```bash
set -euo pipefail
export GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null LC_ALL=C
fixture=$(mktemp -d)
trap 'rm -rf -- "$fixture"' EXIT
cd "$fixture"
git init -b main -q
git config user.name 'Fixture Contributor'
git config user.email fixture@example.invalid
git config commit.gpgsign false
printf 'old\n' > edit.txt
printf 'remove\n' > removed.txt
git add .
git commit -qm first
printf 'new\n' > edit.txt
printf 'add\n' > added.txt
git rm -q removed.txt
git add .
git commit -qm second
test "$(git diff --name-status --diff-filter=D --no-renames HEAD^ HEAD)" = "$(printf 'D\tremoved.txt')"
test "$(git diff --name-only --no-renames HEAD^ HEAD | wc -l | tr -d ' ')" = 3
```

[Git公式マニュアル](https://git-scm.com/docs/git-diff)
