# Python: 保存JUnitの成功・skip・失敗・エラーを集計する

単一の合成レポートで説明します。ケースごとに failure・error・skipped の明示タグを読み、ない場合は成功とします。成果物が欠落していれば結果なしです。JUnit XML全形式や任意の実CI出力を読み込むものではありません。

[公式資料](https://docs.pytest.org/en/stable/how-to/output.html#creating-junitxml-format-files)。Python 3.12を用意し、リポジトリルートから実行します。

```sh
python3 docs/dec5-python-junit-outcomes/verify.py
```
