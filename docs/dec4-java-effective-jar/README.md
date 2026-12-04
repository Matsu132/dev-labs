# 保存済み一覧から Java の同名クラス候補を選択する

JAR の実体を開かず、正規化した `multiRelease` 宣言と、同じクラスの基底・版別エントリの存在だけを比較します。対象は Java 17／21 の通常クラスパス探索に限ります。同梱候補がなければ none と表示し、ディレクトリ名の検証やクラス実行はしません。

```sh
python3 verify.py
```

[公式仕様](https://docs.oracle.com/en/java/javase/21/docs/specs/jar/jar.html#multi-release-jar-files)
