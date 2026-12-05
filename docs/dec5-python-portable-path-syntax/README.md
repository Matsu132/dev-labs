# Python: Windows形式の保存パスをLinux上でも文字列として調べる

保存されたパス文字列の形式が分かっているときは、実行OSに合わせる Path ではなく PureWindowsPath または PurePosixPath を使うと、開くことなく要素を検査できます。ドライブ指定があるだけでは Windows の絶対パスではありません。Windows上での存在やアクセス可否は確認しません。

[Python 3.12 公式資料](https://docs.python.org/3.12/library/pathlib.html#pure-paths)。Python 3.12 を用意し、リポジトリルートで実行します。追加ライブラリ・通信は不要です。

```sh
python3 docs/dec5-python-portable-path-syntax/verify.py
```
