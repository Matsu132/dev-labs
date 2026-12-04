# 整形コミットを分けてGitの行履歴を読む

既知の整形コミットが行の帰属を覆っているとき、通常表示と、そのリビジョンを除外した表示を並べて確認します。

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
printf 'text for review\n' >sample.txt
git add -- sample.txt
git commit -qm 'Write sample line'
original=$(git rev-parse HEAD)
printf '  text for review\n' >sample.txt
git commit -qam 'Indent sample line'
format=$(git rev-parse HEAD)
normal=$(git blame --porcelain -- sample.txt | sed -n '1s/ .*//p')
ignored=$(git blame --porcelain --ignore-rev "$format" -- sample.txt | sed -n '1s/ .*//p')
test "$normal" = "$format"
test "$ignored" = "$original"
```

この例では除外した結果が元の行のコミットを指します。帰属を決定できない箇所や複合変更もあるため、表示結果だけで著作者や変更理由を断定しません。デフォルト設定や履歴は変更しません。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-blame)。
