# Python配布: wheelのRECORD自己行とファイル整合性の違いを確認する

CSVは合成ファイルへのハッシュと長さを記録します。RECORD自己行の空欄は通常のファイルの欠落とは区別します。現行仕様の拒否・許容を全形式で実装するものではありません。旧仕様で別扱いになったRECORD.jws／RECORD.p7s（現在は非推奨の歴史的例外）については本文中に留めます。

合成データのみ。依存追加やネットワークなし。

```sh
python3 verify.py
```

[一次資料](https://packaging.python.org/en/latest/specifications/binary-distribution-format/#the-dist-info-directory)
