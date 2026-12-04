# Python: argparse で明示的な無効化と未指定を分ける

保存済みの設定値があるCLIでは、フラグの未指定と明示的な無効を同じ False にしないようにします。BooleanOptionalAction に default=None を指定し、None のときだけ設定を残します。この例の設定はメモ上の合成値で、実ファイルを読みません。

[Python 3.12 公式資料](https://docs.python.org/3.12/library/argparse.html#argparse.BooleanOptionalAction)。Python 3.12 を用意し、リポジトリルートで実行します。追加ライブラリ・通信は不要です。

```sh
python3 docs/dec5-python-cli-bool-override/verify.py
```
