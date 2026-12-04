# Python SDKオンボーディング: TypedDictで必須キーと実行時の検証を分ける

型注釈が正しい辞書を強制しない例です。必須の欠落と省略可能なフィールドに渡されたnullを明示的に区別します。

合成データのみを使用します。追加依存・ネットワークなし。

```sh
python3 verify.py
```

[一次資料](https://docs.python.org/3.12/library/typing.html#typing.TypedDict)
