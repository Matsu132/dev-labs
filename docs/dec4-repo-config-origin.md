# Git設定の値と適用元を読む

値だけでは、その値を設定したファイルやスコープを取り違えることがあります。設定を変更する前に、`--show-origin` と `--show-scope` を使って確認します。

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
git config --local core.quotePath true
local_setting=$(git config --show-origin --show-scope --get core.quotePath)
command_setting=$(git -c core.quotePath=false config --show-origin --show-scope --get core.quotePath)
test "$(printf '%s\n' "$local_setting" | awk '{print $1,$NF}')" = 'local true'
test "$(printf '%s\n' "$command_setting" | awk '{print $1,$NF}')" = 'command false'
test "$(git config --local --get core.quotePath)" = true
```

`-c` の値はそのコマンドだけで、合成リポジトリの設定に保存されません。調べるキーは絞り、実環境の設定全体やパスをそのまま共有しません。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-config)。
