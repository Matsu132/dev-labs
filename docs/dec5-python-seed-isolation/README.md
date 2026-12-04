# Python: 合成フィクスチャの乱数状態を分離する

[Pythonの乱数再現性に関する注意](https://docs.python.org/3.12/library/random.html#notes-on-reproducibility)を踏まえ、ローカルの合成フィクスチャ生成器ごとに `random.Random(seed)` を用意します。他の生成器の処理はこの状態に影響しません。一方、同じインスタンスを共用すると、その呼び出し順が結果に影響します。

固定シードで2回の再生成を比較し、生成した番号列を保存済みの期待値とも照合します。ここで固定する `randrange` の結果は検証したPython 3.12.16のものです。版をまたいで同じ結果になることや、秘密用途で使えることは保証しません。

Python 3.12を用意し、リポジトリルートで次を実行します。追加依存や通信は不要です。

```sh
python3 docs/dec5-python-seed-isolation/verify.py
```
