use std::{env, fs, path::PathBuf};

fn main() {
    println!("cargo:rerun-if-changed=watched.txt");
    let content = fs::read_to_string("watched.txt").expect("fixture input");
    let out = PathBuf::from(env::var_os("OUT_DIR").expect("build output"));
    let counter = out.join("count.txt");
    let previous = fs::read_to_string(&counter).unwrap_or_else(|_| "0".into());
    let count: u32 = previous.parse().expect("synthetic count");
    fs::write(counter, (count + 1).to_string()).expect("fixture counter");
    fs::write(out.join("fixture.txt"), format!("{}:{}\n", content.trim_end(), count + 1))
        .expect("fixture generated");
}
