package inventory

import (
	"embed"
	"io/fs"
	"slices"
	"testing"
)

//go:embed fixture
var standard embed.FS

//go:embed all:fixture
var complete embed.FS

func TestDirectoryPatterns(t *testing.T) {
	for _, tc := range []struct {
		name string
		fs   embed.FS
		want []string
	}{
		{"standard", standard, []string{"fixture/normal.txt", "fixture/sub/normal.txt"}},
		{"all", complete, []string{"fixture/.notes", "fixture/_draft.txt", "fixture/normal.txt", "fixture/sub/normal.txt"}},
	} {
		t.Run(tc.name, func(t *testing.T) {
			var got []string
			err := fs.WalkDir(tc.fs, "fixture", func(path string, entry fs.DirEntry, err error) error {
				if err != nil {
					return err
				}
				if !entry.IsDir() {
					got = append(got, path)
				}
				return nil
			})
			if err != nil || !slices.Equal(got, tc.want) {
				t.Fatalf("files %v, want %v, error %v", got, tc.want, err)
			}
		})
	}
}
