# Python SDKテスト: coroutineを取得しただけでは動かないことを確認する

未awaitの警告を捕捉し、await後の観測点も別に確認します。標準CPythonで検証します。

合成データのみを使用します。追加依存・ネットワークなし。

```sh
python3 verify.py
```

[一次資料](https://docs.python.org/3.12/library/asyncio-dev.html#detect-never-awaited-coroutines)
