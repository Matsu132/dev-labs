# Python SDKフィクスチャ: 非同期タスクのラベルを混同しないよう点検する

2つのタスクのラベルを同じ待ち合わせ点で比較し、リセットで親の値に戻ることを確認します。ラベルはIDや権限の証明ではありません。

合成データのみを使用します。追加依存・ネットワークなし。

```sh
python3 verify.py
```

[一次資料](https://docs.python.org/3.12/library/contextvars.html#asyncio-support)
