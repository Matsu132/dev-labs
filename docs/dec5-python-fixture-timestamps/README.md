# Python: テスト時刻をUTCに揃え、タイムゾーン欠落を早期に見つける

フィクスチャの時刻が「時点」を表すなら、オフセットのない値から実行環境のタイムゾーンを推測しないようにします。ここでは aware datetime だけを UTC に揃え、同じ時点を比較します。地域名・夏時間、現時刻やOS設定には依存しません。

[Python 3.12 公式資料](https://docs.python.org/3.12/library/datetime.html#aware-and-naive-objects)。Python 3.12 を用意し、リポジトリルートで実行します。追加ライブラリ・通信は不要です。

```sh
python3 docs/dec5-python-fixture-timestamps/verify.py
``
