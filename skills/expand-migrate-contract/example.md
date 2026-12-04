# Toy label record: rename label to displayLabel

The old reader uses `label` and tolerates an extra field. The transitional reader uses `label` as its source of truth while old writers remain; once they are retired and all records agree, the new reader requires `displayLabel`.

| Record | Old reader | Transitional reader | New reader |
| --- | --- | --- | --- |
| Old only | Reads label | Reads label | Unsupported |
| Both, equal | Reads label | Reads label | Reads displayLabel |
| Both, different | Reads label | Reads label; blocks contraction | Do not enable |
| New only | Unsupported | Unsupported while label is authoritative | Reads displayLabel |

Retire old-only writers before backfill and use only transitional writers that keep both names in sync. Backfill copies a missing new value from old, leaves equal pairs and unrelated fields unchanged, and rejects conflicts rather than picking a winner. Run again; require zero additional updates and no conflicts before switching readers.

Drop the old field only after the full local inventory is verified, old readers/writers have been retired, and recovery is understood. After removing `label`, the old reader cannot read the record. This rename is reversible in principle with a separately reviewed reverse transform; redeploying just the old reader after contraction is insufficient.

From the repo root: `node --test skills/expand-migrate-contract/label.test.mjs`.
