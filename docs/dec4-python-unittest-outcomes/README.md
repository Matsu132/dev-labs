# Pythonテスト出力: skip・既知失敗・予想外の成功を集計で分ける

成功、スキップ、既知の失敗、予想外の成功を一件ずつ集計します。予想外の成功は通常成功には含みません。

合成データのみを使用します。追加依存・ネットワークなし。

```sh
python3 verify.py
```

[一次資料](https://docs.python.org/3.12/library/unittest.html#unittest.TestResult)
