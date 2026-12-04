# Local synthetic example: task summary undercounts

One fixed list of three synthetic task flags includes two completed tasks. A passing and a failing build use the same fixture, and the failing build displays one completed task. The path is fixture → normalize → select completed → aggregate → format.

- H1: selection drops a valid completed task; at the midpoint after selection the count will be one.
- H2: rounding or formatting is wrong; at the midpoint the count will still be two.
- Invariant: the selection count is two for this fixture. The first probe belongs after selection, not in every stage.

These records are illustrative, not captured output:

```jsonl
{"run":"good","seq":1,"checkpoint":"after_selection","input_count":3,"selected_count":2,"branch":"completed","invariant_ok":true}
{"run":"bad","seq":1,"checkpoint":"after_selection","input_count":3,"selected_count":1,"branch":"completed","invariant_ok":false}
```

| Ledger row | Evidence | Closure |
| --- | --- | --- |
| P1 after selection | First mismatch is already present at selection output. Narrow to the upstream half and check one normalization boundary next. | Keep no more than two records for this comparison, remove after localization, and delete the temporary output. |
| P2 after normalization (proposed) | If count is two here but one after selection, the new comparison isolates selection. | Run only if needed. Delete it after writing the count regression; verify again without either probe. |

This example localizes a divergence; it does not claim the cause was proven.
