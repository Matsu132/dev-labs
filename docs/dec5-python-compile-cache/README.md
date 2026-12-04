# Python: 更新時刻に頼らない checked-hash バイトコードを検証する

更新時刻とサイズに基づく timestamp と、内容に基づく checked-hash を区別します。この例では対象ソースを実行せず、合成キャッシュをPython 3.12で作成してヘッダーを確認します。フラグ値の解釈は CPython のキャッシュ形式に限ります。異なるPython版へのキャッシュ配布を推奨するものではありません。

[Python 3.12 公式資料](https://docs.python.org/3.12/library/compileall.html)。Python 3.12 を用意し、リポジトリルートで実行します。追加ライブラリ・通信は不要です。

```sh
python3 docs/dec5-python-compile-cache/verify.py
```
