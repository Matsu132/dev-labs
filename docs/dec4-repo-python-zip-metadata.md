# 合成ZIPの順序とメンバー時刻を固定して比較する

ZIP はファイル内容だけでなく書き込み順や `ZipInfo.date_time` などのメタデータも記録します。以下は二つの固定メンバーを無圧縮 (`ZIP_STORED`) でメモリ上に作る例です。ファイルは一切展開しません。

以下を `fixture.py` に保存して `python3 fixture.py` を実行すると、全アサーションが通れば出力なしで終了します。

```python
from io import BytesIO
from zipfile import ZIP_STORED, ZipFile, ZipInfo

MEMBERS = {"a.txt": b"alpha\n", "b.txt": b"beta\n"}
EARLY = (2024, 1, 1, 0, 0, 0)
LATE = (2024, 1, 1, 0, 0, 2)

def build(order, stamp):
    stream = BytesIO()
    with ZipFile(stream, "w", compression=ZIP_STORED) as archive:
        for name in order:
            item = ZipInfo(name, date_time=stamp)
            item.create_system = 3
            item.external_attr = 0o100644 << 16
            archive.writestr(item, MEMBERS[name], compress_type=ZIP_STORED)
    return stream.getvalue()

stable = build(sorted(MEMBERS), EARLY)
assert stable != build(reversed(sorted(MEMBERS)), EARLY)
assert stable != build(sorted(MEMBERS), LATE)
assert stable == build(sorted(reversed(tuple(MEMBERS))), EARLY)
```

時刻以外を固定した比較と順序以外を固定した比較を別々に確認します。ここで保証しているのはこの合成例を同じ実行環境で比較した結果で、全てのPythonバージョン・ZIP生成器・圧縮設定で同一になるという意味ではありません。

[Python公式ドキュメント](https://docs.python.org/3.12/library/zipfile.html#zipfile.ZipInfo)
