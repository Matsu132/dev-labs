# Python: activate に頼らず仮想環境側のインタープリターを確認する

activate は必須ではありません。仮想環境内の Python を直接呼び、sys.prefix が対象環境で、sys.base_prefix と異なることを確認します。標準 venv の --without-pip で一時環境だけを作ります。Linux で検証しました。Windows の実行ファイル名も載せていますが未検証です。

[Python 3.12 公式資料](https://docs.python.org/3.12/library/venv.html)。Python 3.12 を用意し、リポジトリルートで実行します。追加ライブラリ・通信は不要です。

```sh
python3 docs/dec5-python-venv-interpreter/verify.py
```
