# Keep one shareable example in a generated-output folder

The toy uses the following root rules:

```text
/outputs/*
!/outputs/example.txt
```

| Path | Effective result |
| --- | --- |
| outputs/generated.txt | Untracked and ignored by the first rule |
| outputs/example.txt | Not ignored; the exact exception keeps it eligible to share |
| outputs/previous.txt | Already tracked; current ignore rules do not remove it |

Inspect the generated path with `git check-ignore -v -- outputs/generated.txt`. Verify the exception with `git check-ignore -q -- outputs/example.txt`, which exits 1 for this non-ignored path. For the already tracked path, ordinary `check-ignore -q` exits 1 but `git check-ignore --no-index -q -- outputs/previous.txt` exits 0. `git ls-files -- outputs/previous.txt` still lists it. Ignoring the directory itself as `/outputs/` would prevent Git from finding the inside exception.

Run `node --test skills/scope-git-ignore/ignore.test.mjs` from the repository root. This creates only a throwaway Git index; it changes no existing files or history.
