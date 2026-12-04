# Python: コールバックを実行せず必須引数とキーワード制約を検査する

既知のローカル関数の呼び出し形を点検するだけなら inspect.signature(...).bind(...) が使えます。bind は引数の割当を検査し、関数を呼びません。型アノテーションや業務ルールの検査ではありません。

[Python 3.12 公式資料](https://docs.python.org/3.12/library/inspect.html#inspect.Signature.bind)。Python 3.12 を用意し、リポジトリルートで実行します。追加ライブラリ・通信は不要です。

```sh
python3 docs/dec5-python-signature-fixtures/verify.py
```
