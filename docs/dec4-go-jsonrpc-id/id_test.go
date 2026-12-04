package fixture

import (
	"encoding/json"
	"strings"
	"testing"
)

func TestIDs(t *testing.T) {
	for _, tc := range []struct {
		input   string
		numeric bool
		present bool
	}{
		{`{"jsonrpc":"2.0","id":9007199254740993}`, true, true},
		{`{"jsonrpc":"2.0","id":"9007199254740993"}`, false, true},
		{`{"jsonrpc":"2.0","method":"notes/updated"}`, false, false},
	} {
		decoder := json.NewDecoder(strings.NewReader(tc.input))
		decoder.UseNumber()
		var doc map[string]any
		if err := decoder.Decode(&doc); err != nil {
			t.Fatal(err)
		}
		id, present := doc["id"]
		if present != tc.present {
			t.Fatal("presence changed")
		}
		_, num := id.(json.Number)
		if num != tc.numeric {
			t.Fatal("type changed")
		}
		b, err := json.Marshal(doc)
		if err != nil {
			t.Fatal(err)
		}
		var raw map[string]json.RawMessage
		if err = json.Unmarshal(b, &raw); err != nil {
			t.Fatal(err)
		}
		var original map[string]json.RawMessage
		if err = json.Unmarshal([]byte(tc.input), &original); err != nil {
			t.Fatal(err)
		}
		if string(raw["id"]) != string(original["id"]) {
			t.Fatal("lexeme changed")
		}
	}
}
