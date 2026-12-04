# Python: sdist とwheelの保存一覧を必須リソースで比較する

両形式のパスを同じ資材名に正規化済みとして扱います。期待一覧にある資材だけを比較し、READMEやテストなどの別用途の同梱差は障害にしません。実際のアーカイブやディレクトリは開きません。

[公式資料](https://packaging.python.org/en/latest/discussions/package-formats/)。Python 3.12を用意し、リポジトリルートから実行します。

```sh
python3 docs/dec5-python-artifact-resource-lists/verify.py
```
