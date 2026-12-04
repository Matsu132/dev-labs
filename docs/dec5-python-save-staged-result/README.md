# Python: 検証に失敗しても既存レポートを残す一時ファイル保存

保存先と同じディレクトリに候補を用意し、検証に通った後で os.replace します。検証エラーは旧版を残します。同じファイルシステムの置換例で、同時編集の解決や停電時の永続性を保証するものではありません。

[Python 3.12 公式資料](https://docs.python.org/3.12/library/os.html#os.replace)。Python 3.12 を用意し、リポジトリルートで実行します。追加ライブラリ・通信は不要です。

```sh
python3 docs/dec5-python-save-staged-result/verify.py
```
