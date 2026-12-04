# Python: ログ本文を変えずに作業ラベルを付ける

共通のログ本文を保ったまま作業の識別子を付けるには、LoggerAdapter に作業用コンテキストを渡せます。この例は作業ラベルを合成し、ロガーを独立させてメモリ上だけに記録します。ログ基盤や権限・個人データは扱いません。

[Python 3.12 公式資料](https://docs.python.org/3.12/library/logging.html#loggeradapter-objects)。Python 3.12 を用意し、リポジトリルートで実行します。追加ライブラリ・通信は不要です。

```sh
python3 docs/dec5-python-log-context/verify.py
```
