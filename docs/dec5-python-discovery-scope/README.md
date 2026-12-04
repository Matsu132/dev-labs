# Python: unittest の探索でテスト対象名と件数を確認する

unittest discover の -s で探索開始場所、-p でファイル名パターンを選びます。既定の test*.py と独自の integration_*.py を比べます。この検証で使う Python 3.12.16 は、何も一致しない場合に終了 5 と NO TESTS RAN を返します。意図した対象を選べたことは、終了コードとテスト名・件数を合わせて確認します。

[Python 3.12 公式資料](https://docs.python.org/3.12/library/unittest.html#test-discovery)。Python 3.12 を用意し、リポジトリルートで実行します。追加ライブラリ・通信は不要です。

```sh
python3 docs/dec5-python-discovery-scope/verify.py
```
