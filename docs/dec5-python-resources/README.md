# Python: 同梱テキストをディレクトリと ZIP から同じ方法で読む

[importlib.resources](https://docs.python.org/3.12/library/importlib.resources.html) は、同梱データを実ファイルの場所に依存せず扱えます。`files("sample_memo").joinpath("memo.txt").read_text(encoding="utf-8")` を優先し、実パスが必要なAPIには `as_file()` が返すパスを with ブロック内だけ渡します。ZIP 由来の一時ファイルをブロック外に持ち出さないでください。

合成パッケージをソースフォルダと一時 ZIP の両方で読み、UTF-8 メモの内容が一致することを確認します。実際のディストリビューションにファイルが同梱されるかは別の検査です。

## 確認

Python 3.12 を使用します。リポジトリルートで次を実行します。検証時のバージョンは 3.12.16 です。追加パッケージや通信は不要です。

```sh
python3 docs/dec5-python-resources/verify.py
```
