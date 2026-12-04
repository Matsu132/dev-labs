# GitのHEADが指すブランチと固定コミットを区別する

通常のHEADはブランチrefを指し、detached HEADはコミットを直接指します。`symbolic-ref --quiet` はこの差を終了状態でも確認できます。

BashとGitで動く合成例です。作業は一時リポジトリに限ります。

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
printf 'fixture\n' >guide.md
git add -- guide.md
git commit -qm 'Record fixture'
before=$(git rev-parse HEAD)
test "$(git symbolic-ref --quiet HEAD)" = 'refs/heads/sample'
git switch -q --detach HEAD
status=0
git symbolic-ref --quiet HEAD || status=$?
test "$status" -eq 1
test "$(git rev-parse HEAD)" = "$before"
```

同じコミットでもHEADの種類は変わります。detachedの終了状態1を他の実行エラーと混同せず、結果が通常ブランチでない場合は、共有・変更の前にどこで作業しているかを確認します。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-symbolic-ref)。
