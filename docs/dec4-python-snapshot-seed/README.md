# Pythonフィクスチャ: ハッシュシードが違っても同じスナップショットを生成する

二つの固定シードを合成検証の子プロセスだけで指定します。順序のない集合だけを整列し、意味のある配列は維持します。

合成データのみを使用します。追加依存・ネットワークなし。

```sh
python3 verify.py
```

[一次資料](https://docs.python.org/3.12/using/cmdline.html#envvar-PYTHONHASHSEED)
