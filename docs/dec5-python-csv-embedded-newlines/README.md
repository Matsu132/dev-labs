# Python: CSVの引用セル内の改行を行分割せずに検証する

CSV の引用されたセルには改行を含められます。物理行で分割せず、テキストファイルを newline='' で開いて csv.reader に渡します。この例では入力レコードが1件であり、セル内の CRLF も残ることを確認します。既定の改行変換ではレコード件数は同じでもセル内の値が LF に変わります。

[Python 3.12 公式資料](https://docs.python.org/3.12/library/csv.html#csv.reader)。Python 3.12 を用意し、リポジトリルートで実行します。追加ライブラリ・通信は不要です。

```sh
python3 docs/dec5-python-csv-embedded-newlines/verify.py
```
