# Pythonロック: pylockの対象環境と個別パッケージの条件を区別する

pylock全体の対象条件と個別パッケージの選択条件を別々に記録します。合成例の2種類の等式のみを明示的に照合し、未知のマーカーは扱いません。OS・Python設定を自動取得せず、実インストーラの挙動は保証しません。

合成データのみ。依存追加やネットワークなし。

```sh
python3 verify.py
```

[一次資料](https://packaging.python.org/en/latest/specifications/pylock-toml/#packages-marker)
