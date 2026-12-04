# 保存済み出力の差分に固定ラベルと改行方針を付ける

以下はローカルで既に知られている合成テキストだけを比べます。差分は値の診断用に改行なしの行を入力し、`lineterm=""` で制御行も改行なしに整えます。最後に表示する際だけ `\n` で結合します。末尾LFの有無は値差分とは別のフラグで扱います。

以下を `fixture.py` に保存して `python3 fixture.py` を実行すると、全アサーションが通れば出力なしで終了します。

```python
from difflib import unified_diff

def compare(expected_text, observed_text):
    diff = unified_diff(
        expected_text.splitlines(),
        observed_text.splitlines(),
        fromfile="expected",
        tofile="observed",
        lineterm="",
    )
    return "\n".join(diff), expected_text.endswith("\n") != observed_text.endswith("\n")

assert compare("count=1\n", "count=1\n") == ("", False)
lines, final_lf_changed = compare("count=1\n", "count=2\n")
assert lines.splitlines() == [
    "--- expected", "+++ observed", "@@ -1 +1 @@", "-count=1", "+count=2"
]
assert final_lf_changed is False
assert compare("count=1\n", "count=1") == ("", True)
```

対象はLF区切りの合成テキストです。`splitlines()` は改行の種類をそのまま保持しないため、改行形式の監査やバイト同一性確認には別の比較を使います。差分に実データを流す場合の共有可否や秘匿はこの例では扱いません。

[Python公式ドキュメント](https://docs.python.org/3.12/library/difflib.html#difflib.unified_diff)
