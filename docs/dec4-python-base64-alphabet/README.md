# Pythonオフラインフィクスチャ: Base64の不正な文字を黙って捨てず分類する

短い合成テキストで不正文字の扱いを比較します。標準アルファベットの検査例で、MIMEや正準表現は保証しません。

合成データのみを使用します。追加依存・ネットワークなし。

```sh
python3 verify.py
```

[一次資料](https://docs.python.org/3.12/library/base64.html#base64.b64decode)
