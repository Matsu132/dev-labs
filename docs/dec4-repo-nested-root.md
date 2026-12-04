# Gitルートとサブフォルダーの位置を確認する

手順やリンクの基準階層が不明なら、作業ツリーの最上位とそこから見た現在地を別々に確認します。

BashとGitで動く合成例です。対象は一時リポジトリだけです。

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
root=$(pwd -P)
mkdir -p 'docs/example folder'
cd 'docs/example folder'
test "$(git rev-parse --show-toplevel)" = "$root"
test "$(git rev-parse --show-prefix)" = 'docs/example folder/'
git rev-parse --show-prefix
```

`--show-toplevel` は最上位のパス、`--show-prefix` はそこからの位置です。空白入りのパスを1つの引数として保持します。結果を共有する場合は実際の絶対パスを別途伏せます。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-rev-parse)。
