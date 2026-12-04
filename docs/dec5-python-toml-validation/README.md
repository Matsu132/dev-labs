# Python: pyproject の TOML 構文と設定値の検査を分ける

TOML の解析成功はツールが期待する設定値まで保証しません。架空の [tool.demo] の labels は文字列配列と定義します。重複キーは構文解析で失敗しますが、文字列の labels はTOMLとして有効なので別の判定が必要です。これは包装規格や他の設定項目の検証ではありません。

[Python 3.12 公式資料](https://docs.python.org/3.12/library/tomllib.html)。Python 3.12 を用意し、リポジトリルートで実行します。追加ライブラリ・通信は不要です。

```sh
python3 docs/dec5-python-toml-validation/verify.py
```
