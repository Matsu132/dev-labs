# Python: 動的な一時リソースを途中失敗でも逆順に片付ける

複数のファイルや一時領域を条件付きで開く場合、同じ階層の with を固定個数で書けません。ExitStack の enter_context で成功した取得だけを積み、後続の取得が失敗しても、先に取得できたものは逆順に片付きます。この例は何も作らず、開始・終了を記録する合成コンテキストだけを使います。

[Python 3.12 公式資料](https://docs.python.org/3.12/library/contextlib.html#contextlib.ExitStack)。Python 3.12 を用意し、リポジトリルートで実行します。追加ライブラリ・通信は不要です。

```sh
python3 docs/dec5-python-exit-stack/verify.py
```
