package fixture

import (
	"encoding/json"
	"errors"
	"io/fs"
	"os"
	"testing"
	"testing/fstest"
)

func count(f fs.FS, name string) (int, error) {
	b, err := fs.ReadFile(f, name)
	if err != nil {
		return 0, err
	}
	var catalog struct{ Tools []struct{ Name string } }
	if err = json.Unmarshal(b, &catalog); err != nil {
		return 0, err
	}
	return len(catalog.Tools), nil
}

func TestBackends(t *testing.T) {
	root := t.TempDir()
	mem := fstest.MapFS{"one.json": {Data: []byte(`{"tools":[{"name":"fixture"}]}`)}, "empty.json": {Data: []byte(`{"tools":[]}`)}}
	for n, v := range mem {
		if err := os.WriteFile(root+"/"+n, v.Data, 0600); err != nil {
			t.Fatal(err)
		}
	}
	for _, f := range []fs.FS{mem, os.DirFS(root)} {
		if err := fstest.TestFS(f, "one.json", "empty.json"); err != nil {
			t.Fatal(err)
		}
		for n, want := range map[string]int{"one.json": 1, "empty.json": 0} {
			if got, err := count(f, n); got != want || err != nil {
				t.Fatalf("%s %d %v", n, got, err)
			}
		}
		if _, err := count(f, "none.json"); !errors.Is(err, fs.ErrNotExist) {
			t.Fatal(err)
		}
	}
}
