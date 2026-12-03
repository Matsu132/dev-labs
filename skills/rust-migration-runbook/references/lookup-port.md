# Worked leaf: optional dictionary lookup

Use this miniature Python-to-Rust exercise when you need to verify that you
have preserved absence semantics and identified the real owner of a result.
It uses only standard libraries. The code below is illustrative, not a
bundled program.

## Source contract and oracle

The function has no mutation, I/O, FFI or concurrency. Treat an absent key
argument separately from the empty string. A successful lookup borrows the
logical value, and absence is not an error.

```python
def label(labels: dict[str, str], key: str | None) -> str | None:
    return None if key is None else labels.get(key)

labels = {"": "empty key", "ok": "Ready", "blank": ""}
assert label(labels, None) is None
assert label(labels, "") == "empty key"
assert label(labels, "ok") == "Ready"
assert label(labels, "blank") == ""
assert label(labels, "missing") is None
```

## Port and checks

The map owns the strings. Borrow a key for the lookup and return a view
whose lifetime depends on the map, not on the key. The table and test inputs
below use the same values as the source oracle.

```rust
use std::collections::HashMap;

pub fn label<'a>(labels: &'a HashMap<String, String>, key: Option<&str>) -> Option<&'a str> {
    labels.get(key?).map(String::as_str)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn preserves_present_empty_and_missing_cases() {
        let labels = HashMap::from([
            (String::from(""), String::from("empty key")),
            (String::from("ok"), String::from("Ready")),
            (String::from("blank"), String::from("")),
        ]);
        assert_eq!(label(&labels, None), None);
        assert_eq!(label(&labels, Some("")), Some("empty key"));
        assert_eq!(label(&labels, Some("ok")), Some("Ready"));
        assert_eq!(label(&labels, Some("blank")), Some(""));
        assert_eq!(label(&labels, Some("missing")), None);
    }
}
```

Copy the Rust snippet into `src/lib.rs` of an authorized local,
dependency-free test crate. Run or request the source oracle and
`cargo build --offline`, `cargo clippy --offline --all-targets` and
`cargo test --offline` using the installed toolchain. Record what actually
ran. Inspect the port for `unsafe`, `unwrap`/`expect` and `clone` sites;
none should be needed for this example.
