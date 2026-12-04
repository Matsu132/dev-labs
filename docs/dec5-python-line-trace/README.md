# Python: 行トレースでテスト対象の片側の分岐が未実行と気づく

テスト対象が成功しても、分岐の両側を通ったとは限りません。標準の trace で合成関数の return 行を比較します。これは行の実行回数で、網羅的な分岐カバレッジや性能測定ではありません。

[Python 3.12 公式資料](https://docs.python.org/3.12/library/trace.html)。Python 3.12 を用意し、リポジトリルートで実行します。追加ライブラリ・通信は不要です。

```sh
python3 docs/dec5-python-line-trace/verify.py
```
