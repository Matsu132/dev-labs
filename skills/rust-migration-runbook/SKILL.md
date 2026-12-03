---
name: rust-migration-runbook
description: Guide an incremental migration of an existing TypeScript, Python, or Go module to idiomatic Rust. Use for ownership design, borrow-checker triage, or verifying a port against its original behavior.
---

# Rust migration runbook

Port behavior first, then improve the implementation. Keep public contracts
and the original tests as the oracle. Work with the existing local toolchain
and available dependencies; do not install tools, fetch dependencies,
publish, or add a runtime just to make the syntax look familiar.

## 1. Inventory the source before translating

For each module, record its callers/dependencies, input/output and error
contract, test coverage, and side effects. Call out:

- **Ownership:** GC or aliasing assumptions, shared mutation, cleanup, borrowed
  views, and where values need independent lifetimes.
- **Types and failures:** dynamic input, narrowing/validation, absent versus
  explicit null, numeric ranges, exceptions/errors, and cancellation.
- **Concurrency:** scheduling, shared state, ordering, queue bounds, timeouts,
  and how a task is cancelled or joined.
- **FFI and external boundaries:** ownership of buffers/handles, cleanup and
  error conversion. Keep externally visible and unsafe boundaries isolated.

Group modules into pure leaves, orchestration, and side-effect/FFI boundaries.
Choose one small leaf with a runnable oracle. If expected behavior is
ambiguous, capture a source-language test or clearly mark the unresolved
decision; do not silently redefine it in Rust.

## 2. Choose Rust idioms from behavior, not syntax

| Concern | TypeScript | Python | Go | Rust decision |
| --- | --- | --- | --- | --- |
| Presence | `undefined`, `null`, optional property | `None`, missing key, sentinel | `nil`, map lookup with `ok` | Use `Option<T>` for one kind of absence. Use an explicit enum for absent/null/value if the source distinguishes them. Do not treat empty values or zero as absent. |
| Failure | thrown/rejected error; tagged success/failure | exception; sentinel return | `(value, error)`, wrapping, sentinels | Use `Result<T, E>`, `?`, and explicit error conversion. Use `Result<Option<T>, E>` if absence and failure are distinct. Preserve error categories and caller behavior. |
| Data and polymorphism | interfaces, unions, classes | dataclasses, inheritance, protocols | structs, methods, interfaces | Use structs for data, enums for closed variants, traits for behavior. Prefer composition; use dynamic dispatch only when runtime heterogeneous values require it. |
| Shared mutation | object references, closure aliases | mutable containers, shared object graph | pointers, slices sharing backing arrays, shared structs | Pick one owner, use `&T` and short exclusive `&mut T` borrows. Use owned records/IDs to avoid unnecessary cyclic references. Select `Rc<RefCell<T>>` only for necessary single-thread dynamic sharing; use `Arc<T>` for cross-thread shared ownership and synchronization such as `Arc<Mutex<T>>` only when shared state really mutates. |
| Async and concurrency | promises, callbacks, async iterators | coroutines, queues, threads | goroutines, channels, `select`, context cancellation | Use `async` for genuinely asynchronous I/O in the existing runtime; use threads or channels when appropriate. Preserve backpressure, failure/cancellation and join semantics; do not keep a lock guard across `.await`. |
| Untrusted/dynamic values | `unknown`, narrowing, unchecked cast | duck typing or dynamic dictionaries | `any`, type assertion | Validate once at the boundary, then use typed domain data. Preserve missing input, invalid input and business failures separately. |

## 3. Triage ownership problems instead of hiding them

| Diagnostic situation | Likely source habit | Prefer |
| --- | --- | --- |
| Cannot move out of borrowed content (E0507) | Pulling a member from a borrowed object as if assignment copied a reference | Borrow it, e.g. `&record.field` or `.as_ref()`. Move only from an owned value; use `Option::take` when an exclusive mutable owner is intentionally changed to empty. |
| Repeated mutable borrow or simultaneous read/write (E0499/E0502) | Holding aliases into a shared container while mutating it | End the first borrow before the next operation, separate read and mutation, or borrow provably disjoint fields/slices. Do not insert a lock or clone just to satisfy the compiler. |
| Missing lifetime or returned borrow to a local (E0106/E0515) | Returning a GC-retained view without accounting for its owner | Tie an output reference to the input that really owns it; return an owned value when nothing outlives the call. Do not add `'static` or annotation noise to mask the mismatch. |
| Value used again after move (E0382) | Passing a freely copied reference across a helper call | Change the helper to borrow if it needn't own, move at the actual handoff, or justify an intentional independent copy. |

Treat broad `clone()`, `Rc<RefCell<T>>`, and `unwrap()` use as review
findings. They may be justified at specific boundaries, but must not become
default translations for copying references, sharing state, or propagating
errors.

## 4. Port and verify one module at a time

1. Record the source command, environment, and exact contract examples.
   Preserve original tests and extract deterministic parity fixtures when
   tests cannot run in both languages. Keep boundary values, error cases and
   side effects observable.
2. Port a leaf without changing its interface semantics. Write or adapt parity
   tests, then compile it before moving to another module. Port orchestration
   and side-effect/FFI adapters only after the leaf interfaces settle.
3. In the Rust crate/workspace, run or request the applicable local checks:

   ```sh
   cargo build --offline
   cargo clippy --offline --all-targets
   cargo test --offline
   ```

   Re-run the original tests and compare the same inputs, results, errors and
   side effects. Use the existing package/toolchain settings when applicable.
   Cargo's offline flag covers dependency resolution, not arbitrary build
   scripts or tests; inspect them and run under an offline boundary. If a
   toolchain, Clippy, dependency, or original test is unavailable locally, or
   a check would contact a service, stop that check and record it as not run.
   Do not substitute an unverified build claim.
4. Record the module, source baseline, commands and outcomes, contract
   differences, and blocked checks. In the final pass, list each remaining
   `unsafe`, `unwrap`/`expect`, and `clone` site with its reason,
   scope and a tested invariant; flag unjustified sites before handoff.

Use the [worked lookup example](references/lookup-port.md) when you need a
small ownership/error mapping and a parity oracle to rehearse the method.
For language semantics, consult the Rust Book sections
[Understanding Ownership](https://doc.rust-lang.org/book/ch04-00-understanding-ownership.html),
[Error Handling](https://doc.rust-lang.org/book/ch09-00-error-handling.html),
[Validating References with Lifetimes](https://doc.rust-lang.org/book/ch10-03-lifetime-syntax.html),
and [Fearless Concurrency](https://doc.rust-lang.org/book/ch16-00-concurrency.html).
These references identify authoritative sections; the runbook itself can be
used offline.
