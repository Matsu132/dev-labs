fn main() -> std::process::ExitCode {
    if std::env::args_os().nth(1).as_deref() == Some(std::ffi::OsStr::new("hello")) {
        println!("fixture greeting");
        std::process::ExitCode::SUCCESS
    } else {
        eprintln!("usage: fixture-greeting hello");
        std::process::ExitCode::from(2)
    }
}
