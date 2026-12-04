# 保存済み MCP カタログ向け fixture FS

同じ論理名と同じバイトの合成 JSON を `fstest.MapFS` と一時 `os.DirFS` に用意します。テストは `fstest.TestFS` に加え、1件・空・欠落の各ケースを同じカタログ読み込み関数で判定します。本例は MCP 全体の検証器ではありません。

```sh
GOPROXY=off GOSUMDB=off GOTOOLCHAIN=local GOWORK=off GOENV=off go test -count=1 .
```

[Go: fstest](https://pkg.go.dev/testing/fstest#TestFS)
