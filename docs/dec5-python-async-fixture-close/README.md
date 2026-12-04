# Python: 合成async generatorを抜ける前に終了処理を確認する

最初の値だけ読んでbreakしても、aclosingのブロック終了時点でfinallyが実行されます。イベントループ終了後ではなく、ブロック直後の観測点を確認します。本物のMCPサーバー、I/O、通信はありません。

[公式資料](https://docs.python.org/3.12/library/contextlib.html#contextlib.aclosing)。Python 3.12を用意し、リポジトリルートから実行します。

```sh
python3 docs/dec5-python-async-fixture-close/verify.py
```
