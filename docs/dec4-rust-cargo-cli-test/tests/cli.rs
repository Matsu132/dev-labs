use std::process::Command;

#[test]
fn greeting_uses_stdout() {
    let output = Command::new(env!("CARGO_BIN_EXE_fixture-greeting"))
        .arg("hello").output().unwrap();
    assert!(output.status.success());
    assert_eq!(output.stdout, b"fixture greeting\n");
    assert!(output.stderr.is_empty());
}

#[test]
fn invalid_usage_uses_stderr() {
    let output = Command::new(env!("CARGO_BIN_EXE_fixture-greeting"))
        .output().unwrap();
    assert_eq!(output.status.code(), Some(2));
    assert!(output.stdout.is_empty());
    assert_eq!(output.stderr, b"usage: fixture-greeting hello\n");
}
