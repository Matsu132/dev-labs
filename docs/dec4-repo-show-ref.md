# 同名のGitブランチとタグを完全な参照名で確認する

短縮名が同じでも、`refs/heads/` と `refs/tags/` は異なる名前空間です。`--verify` は完全な参照名を確認します。次の例は自分のリポジトリではなく一時リポジトリだけにタグを作ります。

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
git commit --allow-empty -qm first
git -c tag.gpgSign=false tag candidate
git commit --allow-empty -qm second
git branch candidate
test "$(git show-ref --verify --hash refs/heads/candidate)" = "$(git rev-parse HEAD)"
test "$(git show-ref --verify --hash refs/tags/candidate)" = "$(git rev-parse HEAD^)"
if git show-ref --verify --quiet refs/heads/missing; then exit 1; fi
```

[Git公式マニュアル](https://git-scm.com/docs/git-show-ref)
