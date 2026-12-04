# `go:embed` で実際に同梱された名前を確かめる

ディレクトリ指定では `.` と `_` で始まる名前は既定で対象外です。`all:` を付けたディレクトリでは対象に含まれます。`embed.FS` の合成ファイル名だけを比較し、公開や実データは扱いません。

```sh
GOPROXY=off GOSUMDB=off GOTOOLCHAIN=local GOWORK=off go test -count=1 .
```

[Go 公式 embed package](https://pkg.go.dev/embed#hdr-Directives)
