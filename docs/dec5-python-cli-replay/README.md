# Python: 作業場所と標準入力を固定するCLI再生例

[subprocess.run](https://docs.python.org/3.12/library/subprocess.html#subprocess.run)に引数配列、標準入力、独立した作業ディレクトリ、タイムアウトを渡します。合成CLIは作業場所の `labels.json` を使うため、入力が同じでも、作業場所に何を用意するかが再現条件になります。テスト側は2か所に同じJSONを用意し、正常時のJSON出力と、未定義ラベル時の診断・終了コードを確認します。標準出力と標準エラーは結合しません。シェルや外部コマンドは使いません。

リポジトリルートで実行します。

```sh
python3 docs/dec5-python-cli-replay/verify.py
```
