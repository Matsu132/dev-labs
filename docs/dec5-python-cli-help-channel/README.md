# Python CLI: ヘルプと使い方エラーを区別する

保存された想定はヘルプ stdout/0、引数不正 stderr/2、通常の JSON stdout/0 の3種類です。文言全体は固定せず、終了区分とチャネルが別であることを確認します。

[公式資料](https://docs.python.org/3.12/library/argparse.html#exiting-methods)。Python 3.12を用意し、リポジトリルートから実行します。

```sh
python3 docs/dec5-python-cli-help-channel/verify.py
```
