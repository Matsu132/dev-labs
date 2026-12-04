# 保存済み Java クラス版を 17／21 の基準と比較

合成の基底クラス台帳を用い、生成されたクラス版が対象の Java 17／21 の版範囲と一致するか比較します。クラス本体・JAR・multi-release の版選択は対象外です。minor 65535 は preview として別表示し、通常互換に含めません。版以外の実行可能性は保証しません。

```sh
python3 verify.py
```

[公式仕様](https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-4.html#jvms-4.1)
