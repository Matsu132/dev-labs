# Python: doctest で整形差と値の違いを分ける

[doctest のオプション](https://docs.python.org/3.12/library/doctest.html#option-flags)を使い、出力の単語と順序は変えず、空白の区切り数の違いだけを許容します。架空の方角表示 `west   east` と `west east` は既定では不一致です。

`NORMALIZE_WHITESPACE` を使うとこの空白差は通過しますが、`west north` は通りません。空白が仕様の例ではオプションを使わず、単独の例だけに適用するなら `# doctest: +NORMALIZE_WHITESPACE` をその例に付けます。検証スクリプトは標準の `python -m doctest` を3通り実行します。

## 確認

Python 3.12 を使用します。リポジトリルートで次を実行します。検証時のバージョンは 3.12.16 です。追加パッケージや通信は不要です。

```sh
python3 docs/dec5-python-doctest/verify.py
```
