# Python: pipの予定レポートと環境一覧を区別する

installation reportにはインストール操作（dry-runなら予定）、inspectにはその時点の環境一覧が載ります。dry-runかどうかはレポートの外に実行文脈として別に記録します。これは合成の短い例で、pipを実行・依存解決せず、URLを取得しません。 レポートは判定に使う項目だけを抜粋し、完全なpipデータや再インストール用のロックファイルとして扱いません。

[公式資料](https://pip.pypa.io/en/stable/reference/installation-report/)。Python 3.12を用意し、リポジトリルートから実行します。

```sh
python3 docs/dec5-python-pip-report-kinds/verify.py
```
