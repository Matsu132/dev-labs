# Python保存フィクスチャ: BOM付きUTF-8と通常UTF-8の読み取り方針を決める

BOMを許す入力境界ではutf-8-sigを使い、標準JSONテキストとして扱う境界ではutf-8を使います。どちらでも不正バイトは置換しません。

合成データのみを使用します。追加依存・ネットワークなし。

```sh
python3 verify.py
```

[一次資料](https://docs.python.org/3.12/library/codecs.html#encodings-and-unicode)
