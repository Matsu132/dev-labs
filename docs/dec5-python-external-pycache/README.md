# Python: 一時キャッシュをソースツリー外に分けて検査する

キャッシュを無効にせず、成果物候補のツリーから分離したい場合、-X pycache_prefix で別の保存先を指定できます。この例はローカルの合成モジュールだけを読み込み、名前が報告されたキャッシュファイルとソースツリーを確認します。バイトコード自体の内容、配布範囲、別バージョンへの互換性は検証しません。

[Python 3.12 公式資料](https://docs.python.org/3.12/library/sys.html#sys.pycache_prefix)。Python 3.12 を用意し、リポジトリルートで実行します。追加ライブラリ・通信は不要です。

```sh
python3 docs/dec5-python-external-pycache/verify.py
```
