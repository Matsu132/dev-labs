# Python: lru_cache に入っていない設定変更をテストで見つける

lru_cache のキーは呼び出し引数です。外から参照した設定が変わっても、自動で再計算されません。合成例で設定の変更点に cache_clear を置く効果を確認します。設定版を引数にする方法やキャッシュを置かない設計も選べます。共有・永続キャッシュの扱いは対象外です。

[Python 3.12 公式資料](https://docs.python.org/3.12/library/functools.html#functools.lru_cache)。Python 3.12 を用意し、リポジトリルートで実行します。追加ライブラリ・通信は不要です。

```sh
python3 docs/dec5-python-cache-invalidation/verify.py
```
