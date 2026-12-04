# Python→TypeScript: JSONL内の値の改行と行境界を区別する

PythonでUTF-8の合成メモ2件を書き、TypeScriptで行ごとに読む例です。1件目の値には改行がありますが、書き出しではエスケープされて物理行を追加しません。末尾の改行だけは任意とし、空行は拒否します。Node.js 26.14.0 を PATH に置きます。

[公式資料](https://jsonlines.org/)。Python 3.12を用意し、リポジトリルートから実行します。

```sh
python3 docs/dec5-python-jsonl-newlines/verify.py
```
