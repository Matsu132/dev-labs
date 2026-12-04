# Python: pyprojectと保存wheelメタデータの配布名を照合する

[Python Packaging の名前正規化](https://packaging.python.org/en/latest/specifications/name-normalization/)に従い、静的な `project.name` と保存済みwheelメタデータの `Name` を比べます。対象はプロジェクトの配布名で、import名やwheelのファイル名ではありません。大小文字と連続する `.`, `_`, `-` の差は仕様上同じ名前になることがあります。

同一、不一致、`Name` の欠落、重複の4件を合成テキストで検証します。元の値は書き換えません。実wheelを読み込まず、版・ハッシュ・インストール可否も調べません。

Python 3.12を用意し、リポジトリルートで次を実行します。追加依存や通信は不要です。

```sh
python3 docs/dec5-python-wheel-name/verify.py
```
