# レビューに向けてディレクトリ別の変更ファイル割合を確認する

`--dirstat=files,0` は変更ファイル数で見ます。割合は変更行数でもレビューの所要時間でもありません。`0` は最低表示割合を指定し、`cumulative` を使うと子の割合が親にも計上され、合計が100%を超えることがあります。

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
mkdir -p docs tooling
printf 'old\n' > docs/a
printf 'old\n' > docs/b
printf 'old\n' > tooling/c
git add .
git commit -qm first
printf 'new\n' >> docs/a
printf 'new\n' >> docs/b
for ((i=0; i<30; i++)); do printf '%s\n' "$i"; done >> tooling/c
git add .
git commit -qm second
report=$(git diff --dirstat=files,0 HEAD^ HEAD)
printf '%s\n' "$report" | grep -F '66.6% docs/' >/dev/null
printf '%s\n' "$report" | grep -F '33.3% tooling/' >/dev/null
```

[Git公式マニュアル](https://git-scm.com/docs/git-diff)
