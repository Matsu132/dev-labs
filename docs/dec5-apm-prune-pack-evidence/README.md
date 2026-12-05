# Review saved APM prune-to-pack evidence

[APM v0.39.4](https://github.com/microsoft/apm/releases/tag/v0.39.4) and [change #5780](https://github.com/microsoft/apm/pull/5780) describe recording dev-only status for surviving dependencies after a complete reachability walk, so an immediate pack can exclude them without another install.

This example uses synthetic reachability and pack inventory records for the **same snapshot**. When reachability evidence is complete, a dependency reached via a production path is not dev-only even if it also has a dev path. When reached only via a dev path, report whether its exact identifier appears in a complete pack inventory. That inventory is an observed list of entries, not a determination of why any entry was included. An empty observed inventory differs from an unobserved inventory. Incomplete reachability, an incomplete or missing inventory, a snapshot mismatch, or no recorded path yields `unknown`.

This does not walk dependency graphs, predict APM's lockfile flags, or validate a real pack. Run `node --test docs/dec5-apm-prune-pack-evidence/check.test.mjs` from the repository root. No APM install or invocation, archive creation, network, or dependencies.
