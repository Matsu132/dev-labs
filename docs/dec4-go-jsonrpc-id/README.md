# 保存した JSON-RPC ID の型と桁を保つ

合成の ID について `json.Decoder.UseNumber` を指定し、2^53 より大きい数値、数値に見える文字列、ID を持たない通知を個別に検証します。標準ライブラリのみ。通信しない最小の読み込み例であり、プロトコル全体の検査器ではありません。

```sh
GOPROXY=off GOSUMDB=off GOTOOLCHAIN=local GOWORK=off GOENV=off go test -count=1 .
```

[Go UseNumber](https://pkg.go.dev/encoding/json#Decoder.UseNumber)
