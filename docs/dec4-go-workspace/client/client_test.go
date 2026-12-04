package client

import "testing"

func TestName(t *testing.T) {
	if got := Name(); got != "fixture" {
		t.Fatalf("unexpected name: %q", got)
	}
}
