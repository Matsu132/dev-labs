# Python: 移行前に期待した廃止警告だけをテストで確認する

廃止予定のAPIの移行では、warnings.catch_warnings の内側で対象の警告を記録し、そのカテゴリと案内を確認できます。テストの外に全体設定を残さないようにし、警告の有無と機能の結果は別に確認します。この例は合成した関数だけを使います。

[Python 3.12 公式資料](https://docs.python.org/3.12/library/warnings.html#testing-warnings)。Python 3.12 を用意し、リポジトリルートで実行します。追加ライブラリ・通信は不要です。

```sh
python3 docs/dec5-python-deprecation-warning-tests/verify.py
```
