//! Four independent local documentation tests.
//!
//! Ordinary example:
//! ```
//! assert_eq!(2 + 2, 4);
//! ```
//!
//! Compiled without running:
//! ```no_run
//! panic!("a no_run example should not run");
//! ```
//!
//! Expected compilation error:
//! ```compile_fail
//! let _: u8 = "not a number";
//! ```
//!
//! Skipped:
//! ```ignore
//! let _: u8 = "skipped";
//! ```
