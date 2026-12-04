package app

import (
	"testing"

	"example.invalid/demo-word"
)

func TestVendoredWord(t *testing.T) {
	if got := word.Label(); got != "offline" {
		t.Fatalf("unexpected word: %q", got)
	}
}
