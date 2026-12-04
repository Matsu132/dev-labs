# Python: 診断コード列挙で意図しない値の重複を検出する

診断結果の内部 Enum に同じ値を2件書くと、Python は通常、後の定義を別名にします。通常の列挙と __members__ の違いを確認し、外部互換のための別名を意図していない定義には @unique を使います。既存の別名を一律に消すことは目的ではありません。

[Python 3.12 公式資料](https://docs.python.org/3.12/library/enum.html#enum.unique)。Python 3.12 を用意し、リポジトリルートで実行します。追加ライブラリ・通信は不要です。

```sh
python3 docs/dec5-python-enum-discrete-outcomes/verify.py
``
