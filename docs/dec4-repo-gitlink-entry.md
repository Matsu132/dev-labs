# Git一覧で通常フォルダーとgitlinkを見分ける

別リポジトリのコミットを指すgitlinkは、同じようにフォルダーとして見えても通常のtreeとは異なります。

BashとGitで動く合成例です。作業は一時リポジトリ内に限ります。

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
mkdir ordinary
printf 'fixture\n' >ordinary/sample.txt
git add -- ordinary
git commit -qm 'Record a normal directory'
target=$(git rev-parse HEAD)
git update-index --add --cacheinfo "160000,$target,linked-example"
git commit -qm 'Add inert gitlink entry'
test "$(git ls-tree HEAD -- ordinary | awk '{print $1,$2}')" = '040000 tree'
test "$(git ls-tree HEAD -- linked-example | awk '{print $1,$2}')" = '160000 commit'
```

合成gitlinkには手元のコミットIDを入れていますが、実際のサブモジュールの構成・初期化・取得は行いません。モードと型の確認だけで、参照先の可用性は判断できません。

一次資料: [公式マニュアル](https://git-scm.com/docs/gitsubmodules)。
