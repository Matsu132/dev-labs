package fixture

import (
	"encoding/json"
	"testing"
)

type result struct {
	Structured json.RawMessage `json:"structuredContent,omitempty"`
}

func kind(raw json.RawMessage) string {
	if len(raw) == 0 {
		return "absent"
	}
	if string(raw) == "null" {
		return "null"
	}
	if raw[0] == '{' {
		return "object"
	}
	return "invalid"
}
func TestFieldShape(t *testing.T) {
	cases := map[string]string{
		`{}`: "absent", `{"structuredContent":null}`: "null",
		`{"structuredContent":[]}`: "invalid", `{"structuredContent":{}}`: "object",
		`{"structuredContent":{"optional":null}}`: "object",
	}
	for input, want := range cases {
		var r result
		if err := json.Unmarshal([]byte(input), &r); err != nil {
			t.Fatal(err)
		}
		if got := kind(r.Structured); got != want {
			t.Fatalf("got %s, want %s", got, want)
		}
		b, err := json.Marshal(r)
		if err != nil {
			t.Fatal(err)
		}
		if string(b) != input {
			t.Fatal("field shape changed")
		}
	}
}
