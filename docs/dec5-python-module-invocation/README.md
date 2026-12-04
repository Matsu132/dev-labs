# Python: パッケージ内の相対importを -m で正しい文脈から実行する

パッケージに属するコマンドは、パッケージの親ディレクトリから Python の -m で実行すると相対 import の基準を持てます。直接ファイルを渡す実行と当該パッケージのインストールは別です。合成ファイルだけで比較します。

[Python 3.12 公式資料](https://docs.python.org/3.12/using/cmdline.html#cmdoption-m)。Python 3.12 を用意し、リポジトリルートで実行します。追加ライブラリ・通信は不要です。

```sh
python3 docs/dec5-python-module-invocation/verify.py
```
