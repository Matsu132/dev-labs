# Python: 作業ツリーからのimportを配布物の証明にしない

同じ架空モジュールをflat構成とsrc構成に配置し、作業ツリーの起点で見つかるかを比較します。srcをテストの探索パスに明示すれば見つかっても、インストールしたという意味ではありません。検索パスは隔離した一時ディレクトリだけです。

[公式資料](https://packaging.python.org/en/latest/discussions/src-layout-vs-flat-layout/)。Python 3.12を用意し、リポジトリルートから実行します。

```sh
python3 docs/dec5-python-source-import-confidence/verify.py
```
