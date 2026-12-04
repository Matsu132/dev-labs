# Gitコミットを含むローカルブランチを調べる

`git branch --contains` はブランチ名の一致ではなく、指定コミットがそのブランチの履歴に含まれるかを見ます。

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
printf 'base\n' >story.txt
git add -- story.txt
git commit -qm 'Fixture base'
base=$(git rev-parse HEAD)
git switch -qc feature
printf 'feature\n' >story.txt
git commit -qam 'Feature change'
feature=$(git rev-parse HEAD)
test "$(git branch --format='%(refname:short)' --contains "$base")" = "$(printf 'feature\nsample')"
test "$(git branch --format='%(refname:short)' --contains "$feature")" = feature
```

祖先は両方、枝の先にある変更は一方にだけ含まれます。これは実際のコミットIDの先祖関係なので、別IDとして適用された変更の内容同等性は判断しません。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-branch)。
