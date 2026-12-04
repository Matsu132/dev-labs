---
name: property-testing-runbook
description: Design a property test from a behavioral contract, reproduce and shrink a failure, and preserve a fixed regression case. Use when one or two examples cannot cover the input space of an ordinary local software component.
---

# Property-testing runbook

Work on owned local software and synthetic values only. Do not use private
inputs, live systems or external calls. Keep ordinary example tests: they
pin representative behavior that an under-specified property might miss.

1. **State the contract first.** For numeric sorting, the output is
   nondecreasing, has the same multiplicity of each input value, and must not
   mutate the caller's array. Idempotence can supplement these checks, but it
   cannot replace numeric order; an alphabetical sort can also be idempotent.
   Decide which input values are in scope before writing the generator.
2. **Generate the boundary as well as the middle.** Exercise empty and
   singleton arrays, equal values, negative values, zero, and adjacent digit
   lengths (for example 2 and 10). Include small composed arrays. Record the
   case budget, generator version, test revision and ordering of examples
   so the exercise is repeatable.
3. **Check the property itself.** Run it against the expected implementation
   and an intentionally wrong local implementation. If both pass, strengthen
   the property or the generator rather than accepting green as proof.
4. **Reproduce before shrinking.** Save the first failing case, property name,
   generator/test revision, and seed and replay path where the framework
   supplies them. Replay with the same settings. [fast-check's parameter
   reference](https://fast-check.dev/docs/api/interfaces/Parameters/) documents
   `seed` and `path` for replay. This Skill's toy uses deterministic case
   ordinals instead of a framework seed; do not interchange those identifiers.
5. **Shrink without changing the contract.** Remove inputs and simplify values
   while rechecking the same failure invariant. Keep the best valid failing
   case found and record the failure kind. A framework shrinker does not
   guarantee that its final case is globally minimal.
6. **Pin a direct regression.** Add one tiny ordinary test with concrete
   expected output independent of the generator. Verify that it fails on the
   wrong implementation and passes on the intended one. Rerun the property
   cases after the fix to guard against overfitting the single case.

Use this [sorting example](example.md) and its local synthetic tests to
practice the entire path. Report the checked property, replay evidence,
minimal-in-practice fixture, fixed regression and test outcomes. Treat
an unchanged or incomplete run as such, not proof of correctness.
