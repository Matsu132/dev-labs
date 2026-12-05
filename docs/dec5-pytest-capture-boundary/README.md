# pytestでPython出力とファイル記述子の出力を区別する

`print()` の出力を確かめるだけなら `capsys` を使えます。標準出力のファイル記述子に直接書くコードも検証する場合は `capfd` を使います。

| 出力 | `capsys.readouterr().out` | `capfd.readouterr().out` |
| --- | --- | --- |
| `print()` | 読み取れる | 読み取れる |
| `os.write(1, ...)` | 読み取れない | 読み取れる |

「読み取れない」は個別のフィクスチャから見えないという意味です。pytest全体のキャプチャ結果や端末での表示とは別です。テストは固定文字列のみを出力し、サブプロセスやネットワークを使いません。

pytestが使える環境でリポジトリのルートから実行します。パッケージやCIの依存は追加しません。

```sh
python -m pytest -q docs/dec5-pytest-capture-boundary/test_capture.py
```

[pytest公式ガイド: テスト関数内でキャプチャ結果を読む](https://docs.pytest.org/en/stable/how-to/capture-stdout-stderr.html#accessing-captured-output-from-a-test-function)
