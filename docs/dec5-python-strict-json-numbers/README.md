# Python: JSON成果物で有限でない数値を出力しない

数値を含むJSON成果物で NaN や Infinity を出すと、標準JSONを使う読み手では扱えません。出力側では allow_nan=False を指定し、未計測値を数値に見せないようにします。例の変換は合成値のみで、入力側の解析設定までは扱いません。

[Python 3.12 公式資料](https://docs.python.org/3.12/library/json.html#infinite-and-nan-number-values)。Python 3.12 を用意し、リポジトリルートで実行します。追加ライブラリ・通信は不要です。

```sh
python3 docs/dec5-python-strict-json-numbers/verify.py
```
