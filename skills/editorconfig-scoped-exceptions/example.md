# A three-path EditorConfig walk-through

The `*.ini.txt` snippets are inert. They stand for, respectively, `.editorconfig` above the toy project, its root file, and its `docs/.editorconfig`. Do not install the snippets in a real checkout.

| File under project | indent_size | trim_trailing_whitespace | Why |
| --- | --- | --- | --- |
| src/label.ts | 2 | true | Project defaults |
| docs/generate.ts | 4 | true | The closer docs config overrides only indentation |
| docs/guide.md | 4 | false | Its local Markdown section keeps intentional hard line breaks |

The project root's `root = true` leaves out the invented parent setting `charset = latin1` for all three paths. Inside `docs`, both sections match the Markdown file; the later section changes only trimming, so indentation stays 4. A Markdown source fragment such as `Line one␠␠` followed by a newline may use two spaces to request a hard line break; the visible `␠` characters here only represent spaces.

Run `node --test skills/editorconfig-scoped-exceptions/example.test.mjs` from the repository root. This narrow local test checks the fixture ordering and effective values for the patterns used here, not a general EditorConfig parser or a real editor.
