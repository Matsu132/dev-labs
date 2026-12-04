# Python: 配布パッケージ名と import 名を取り違えず問い合わせる

version には配布名を渡し、import 名から配布候補を調べるには packages_distributions を使います。後者は複数候補があり得るので、先頭を実プロジェクトの正解として扱いません。合成した dist-info のみを読み、配布の作成・導入・対象モジュールの import は行いません。

[Python 3.12 公式資料](https://docs.python.org/3.12/library/importlib.metadata.html#mapping-import-to-distribution-packages)。Python 3.12 を用意し、リポジトリルートで実行します。追加ライブラリ・通信は不要です。

```sh
python3 docs/dec5-python-distribution-import/verify.py
```
