package main

import (
	"fmt"
	"runtime"
)

func main() {
	_, file, _, ok := runtime.Caller(0)
	if !ok {
		panic("source position unavailable")
	}
	fmt.Println(file)
}
