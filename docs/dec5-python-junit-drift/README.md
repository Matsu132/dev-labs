# Python: JUnitの時間差だけを除外して結果の回帰を見つける

[pytestのJUnit XML出力](https://docs.pytest.org/en/stable/how-to/output.html#creating-junitxml-format-files)では時間と結果が同じ成果物に記録されます。この例は1つのテストスイートを持つ、小さな合成XMLのみを解析します。

対象とする差分は `testcase` の `time` 属性だけです。スイート時刻や別の属性は無視しません。`classname` と `name` の組でケースを識別し、欠落や重複は比較不能とします。正常からskip、failureへの変化や非時刻属性の変更は検出します。ケース順やXMLテキスト全般を正規化するツールではありません。

Python 3.12を用意し、リポジトリルートで次を実行します。追加依存や通信は不要です。

```sh
python3 docs/dec5-python-junit-drift/verify.py
```
