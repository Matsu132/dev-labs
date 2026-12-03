# Tool Pin compatibility vectors

These synthetic vectors are shared by the library and compiled verification CLI tests. Each fixed pin is a test expectation, not an approval for a real tool. The declaration strings preserve their on-disk UTF-8 and JSON number spellings when passed to the CLI. Equivalent inputs differ in member order, escape spelling, or numeric spelling; changed inputs reorder array elements.

The expected SHA-256 values were cross-checked against independently written canonical UTF-8 test strings. Do not regenerate expectations from the implementation under test; an intentional digest format change needs separate compatibility review. The vectors describe this implementation only, not conformance to an external canonicalization standard.
