# 保存済み .NET runtimeconfig から安定版候補を比較

実際の .NET ホストを起動せず、単一 framework と安定版の合成提供一覧を比較します。対象は `Disable` と `LatestPatch` のみで、preview、複数 framework、環境や CLI の上書き、依存 framework、ホスト実在性は扱いません。対象外は unsupported とします。

```sh
python3 verify.py
```

[公式仕様](https://learn.microsoft.com/en-us/dotnet/core/versions/selection)
