package fixture

import "testing"

func TestPass(t *testing.T) {
	t.Log("synthetic line containing FAIL")
}

func TestSkip(t *testing.T) {
	t.Skip("synthetic case")
}
