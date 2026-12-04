# Python: 小数の境界値で丸め規則の違いをテストする

結果が小数点以下2桁でも、ちょうど中間の入力をどう扱うかは規則で異なります。合成スコアを文字列から Decimal に変換し、quantize で桁と丸め規則を明示します。このサンプルに分野固有の丸め規則は含めません。

[Python 3.12 公式資料](https://docs.python.org/3.12/library/decimal.html#rounding-modes)。Python 3.12 を用意し、リポジトリルートで実行します。追加ライブラリ・通信は不要です。

```sh
python3 docs/dec5-python-decimal-quantize/verify.py
``
