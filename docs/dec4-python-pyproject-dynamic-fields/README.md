# Python配布: pyprojectの静的値とdynamic宣言の衝突を確認する

すべて構文上は正しいTOMLです。PEP 621に従い、静的なversion、動的なversion、二重指定、動的nameを区別します。バックエンドの処理は行いません。

合成データのみ。依存追加やネットワークなし。

```sh
python3 verify.py
```

[一次資料](https://packaging.python.org/en/latest/specifications/pyproject-toml/#dynamic)
