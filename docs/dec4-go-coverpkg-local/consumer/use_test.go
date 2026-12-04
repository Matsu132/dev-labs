package consumer

import "testing"

func TestValue(t *testing.T) {
	if Value() != 4 {
		t.Fatal("unexpected value")
	}
}
