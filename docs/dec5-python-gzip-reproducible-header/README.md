# Python: gzip成果物に作成時刻と元ファイル名を入れず比較する

同じ内容でも gzip ヘッダーの時刻や元の名前が違うとアーカイブのバイトが変わります。配布側でその2項目が不要なら、GzipFile の mtime=0 と filename='' を明示できます。例は同じ Python 3.12 環境内の一致だけを確認し、圧縮ライブラリのバージョンをまたぐ一致までは保証しません。

[Python 3.12 公式資料](https://docs.python.org/3.12/library/gzip.html#gzip.GzipFile)。Python 3.12 を用意し、リポジトリルートで実行します。追加ライブラリ・通信は不要です。

```sh
python3 docs/dec5-python-gzip-reproducible-header/verify.py
```
