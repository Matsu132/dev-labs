# PRの参考Issueと完了時の自動閉鎖を分ける

関連情報として参照したいだけなら閉鎖キーワードを使いません。完了時に閉じる指定は、そのPRが対象Issueを実際に完了する場合に限ります。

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
# Local text fixture only: no GitHub requests.
printf '%s\n' 'Related: #12' 'Closes #34' 'Closes #56' >guide.md
test "$(sed -n '1p' guide.md)" = 'Related: #12'
test "$(sed -n '2p' guide.md)" = 'Closes #34'
test "$(sed -n '3p' guide.md)" = 'Closes #56'
```

| 合成PR本文 | ベース | 結果の読み方 |
| --- | --- | --- |
| `Related: #12` | 既定 | 参考として記載し、自動閉鎖は意図しない |
| `Closes #34` | 既定 | 対象Issueを完了し、PRがマージされたときの閉鎖を意図 |
| `Closes #56` | 非既定 | 本文の閉鎖キーワードは解釈されない |

ローカル例はテキストの確認で、GitHubによる閉鎖動作を実行したテストではありません。

一次資料: [公式マニュアル](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue)。
