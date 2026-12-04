# Python: unittest.mock の差し替え先を import 後の参照位置で選ぶ

[unittest.mock の差し替え先](https://docs.python.org/3.12/library/unittest.mock.html#where-to-patch)は、その名前が使われる場所で決めます。例では `aisle_card.py` が `from source import label_for` として取り込むため、import 済みのカードは `aisle_card.label_for` を参照します。

`patch("source.label_for")` ではカードの結果は変わりません。`patch("aisle_card.label_for", autospec=True)` なら結果が変わり、呼び出し引数も検査でき、元のシグネチャと違う呼び出しは `TypeError` になります。`import source` として `source.label_for` を利用する設計では、参照位置が異なります。

## 確認

Python 3.12 を使用します。リポジトリルートで次を実行します。検証時のバージョンは 3.12.16 です。追加パッケージや通信は不要です。

```sh
python3 docs/dec5-python-patch-lookup/verify.py
```
