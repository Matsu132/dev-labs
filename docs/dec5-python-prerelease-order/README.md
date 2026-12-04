# Python: バージョン順とプレリリースの候補選択を分ける

dev、RC、正式版の順序と、正式版とRCを同時に比較した場合の候補は別です。既存のpackagingがある環境（検証では26.4）だけで実行します。依存は追加せず、実際のpip解決やインストールの方針を推測しません。

[公式資料](https://packaging.python.org/en/latest/specifications/version-specifiers/#handling-of-pre-releases)。Python 3.12を用意し、リポジトリルートから実行します。

```sh
python3 docs/dec5-python-prerelease-order/verify.py
```
