# Python: dataclass のテスト用データにインスタンス別の一覧を作る

ケースごとに書き換える一覧の既定値は field(default_factory=list) を使って、インスタンス作成ごとに新しく作ります。この例では list をクラス定義へ直接置いた失敗例と、2個の独立したインスタンスを比較します。明示的に同じリストを渡した場合のコピーは行いません。

[Python 3.12 公式資料](https://docs.python.org/3.12/library/dataclasses.html#default-factory-functions)。Python 3.12 を用意し、リポジトリルートで実行します。追加ライブラリ・通信は不要です。

```sh
python3 docs/dec5-python-dataclass-new-list/verify.py
```
