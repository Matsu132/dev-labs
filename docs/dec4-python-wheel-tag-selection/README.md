# Python配布: wheelのPython・ABI・環境タグを分けて選ぶ

固定ターゲットが提供する互換タグの完全一致だけを使います。Python・ABI・platformを分け、圧縮タグをドットで展開した組み合わせを比較します。優先順位付け、wheelの取得、実ホスト推定はしません。

合成データのみ。依存追加やネットワークなし。

```sh
python3 verify.py
```

[一次資料](https://packaging.python.org/en/latest/specifications/platform-compatibility-tags/)
