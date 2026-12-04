# Synthetic contributor display grouping

The demo generates three commits in a throwaway repository. There is no real person or email; all addresses use the reserved `example.invalid` domain.

```text
Toy Author <toy-author@example.invalid> T. Author <toy-alias@example.invalid>
```

| Stored author | Canonical display |
| --- | --- |
| T. Author <toy-alias@example.invalid> | Toy Author <toy-author@example.invalid> |
| Toy Author <toy-author@example.invalid> | Toy Author <toy-author@example.invalid> |
| Other Toy <other@example.invalid> | Other Toy <other@example.invalid> |

Compare raw author fields to mapped fields: raw stays three distinct entries, mapped groups the first two while preserving the third. The original commit IDs remain unchanged. The example does not assert how a hosted service displays these records.

Run `node --test skills/review-git-mailmap/mailmap.test.mjs` from the repository root. It uses only an already-installed Git executable and the local disposable fixture.
