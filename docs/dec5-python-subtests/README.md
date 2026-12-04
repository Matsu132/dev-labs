# Python: 表形式テストの複数失敗行を subTest で見分ける

[unittest の subTest](https://docs.python.org/3.12/library/unittest.html#distinguishing-test-iterations-using-subtests) は、同じ検査を複数の入力で繰り返すときに、失敗をケース単位で記録できます。ここでは架空の数量表で `west` と `east` が誤り、`central` は正常です。

通常のループは `west` で止まります。同じループで `with self.subTest(aisle=aisle):` を使うと、`west` と `east` の両方がラベル付きで報告されます。最後に修正済みの数量を渡すと成功します。これは独立した入力の診断に便利ですが、テストケースごとに別の `setUp` が必要なら個別のテストに分けます。

## 確認

Python 3.12 を使用します。リポジトリルートで次を実行します。検証時のバージョンは 3.12.16 です。追加パッケージや通信は不要です。

```sh
python3 docs/dec5-python-subtests/verify.py
```
