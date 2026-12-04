package filter

import "testing"

func TestRoute(t *testing.T) {
	for _, name := range []string{"plain route", "Region/North", "Region/South"} {
		t.Run(name, func(t *testing.T) { t.Log("fixture ran") })
	}
}
