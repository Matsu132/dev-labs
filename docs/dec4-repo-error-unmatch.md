# 配布に必要なファイルがGitのインデックスにあるか確認する

ディスク上の存在、インデックスに登録済み、HEADにコミット済みは別々です。`--error-unmatch` を一つずつ実行し、ファイル名のパターン解釈を避けるため `:(literal)` と `--` を使います。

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
: > 'tracked file.txt'
: > 'local file.txt'
git add -- 'tracked file.txt'
git ls-files --error-unmatch -- ':(literal)tracked file.txt' >/dev/null
test -f 'local file.txt'
if git ls-files --error-unmatch -- ':(literal)local file.txt' >/dev/null 2>&1; then exit 1; fi
if git rev-parse --verify HEAD >/dev/null 2>&1; then exit 1; fi
```

[Git公式マニュアル](https://git-scm.com/docs/git-ls-files)
