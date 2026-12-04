# 作成せずにGitのブランチ名候補を確認する

短いローカルブランチ名と `refs/heads/...` のような完全refは、渡す形式に合わせて検査します。文字列の合否は、同名がすでに存在するかどうかとは別です。

次のブロックは Bash と Git がある環境で、合成データだけを使います。

```bash
set -eu
git check-ref-format --branch 'docs/example-guide'
git check-ref-format 'refs/heads/docs/example-guide'
for candidate in 'docs/bad name' 'docs/double..dot' '-leading-dash'; do
  if git check-ref-format --branch "$candidate"; then
    echo 'Expected an invalid branch candidate' >&2
    exit 1
  fi
done
```

最初の2件は成功し、空白、連続ドット、先頭ハイフンを含む短い候補は失敗します。`--branch` は短い名前向けで、一部の履歴参照記法はリポジトリ内で展開されます。候補の検査が通っても作成・改名はしていません。

一次資料: [Git公式マニュアル](https://git-scm.com/docs/git-check-ref-format)。
