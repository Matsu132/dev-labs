# Gitのfirst-parent履歴で統合の流れを追う

`--first-parent` はマージで第1親だけをたどります。この例では統合コミットを残しつつ、トピック固有のコミットを通常履歴と区別します。squashやfast-forwardには同じ形の統合コミットがありません。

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
git commit --allow-empty -qm base
git switch -qc topic
git commit --allow-empty -qm topic-change
git switch -q main
git merge --no-ff -qm integrate topic
test "$(git log -1 --format=%s)" = integrate
git log --format=%s | grep -Fx topic-change >/dev/null
first=$(git log --first-parent --format=%s)
printf '%s\n' "$first" | grep -Fx integrate >/dev/null
if printf '%s\n' "$first" | grep -Fx topic-change >/dev/null; then exit 1; fi
```

[Git公式マニュアル](https://git-scm.com/docs/git-log)
