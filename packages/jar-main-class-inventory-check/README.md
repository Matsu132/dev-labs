# JAR Main-Class inventory check

Check whether a saved `Main-Class` declaration has a corresponding ordinary root-level `.class` member in a saved inventory. The [Java JAR specification](https://docs.oracle.com/en/java/javase/23/docs/specs/jar/jar.html) defines `Main-Class` as a class name, without the `.class` suffix, and defines the manifest continuation format.

```sh
node packages/jar-main-class-inventory-check/cli.mjs packages/jar-main-class-inventory-check/examples/MANIFEST.MF packages/jar-main-class-inventory-check/examples/members.json
```

Supply a saved UTF-8 manifest (or its main section) and `{"layout":"standard","members":[{"path":"…","kind":"file"}]}`. The checker reads only the first section, joins continuation lines by removing their initial space, supports CRLF/LF/CR, and limits manifest physical lines to 72 UTF-8 bytes. Header names compare case-insensitively. Class names use a documented ASCII Java binary-name subset; class member paths compare literally and case-sensitively.

Use explicit `special` or `unknown` for a nonstandard or unverified layout. A standard listing that lacks the root class but contains recognized BOOT-INF/WEB-INF class layouts, or only a matching versioned class in an explicitly multi-release JAR, is unconfirmed rather than treated as supported. Root and versioned entries are not interchangeable. The result only confirms listed root-member presence; it does not certify the class is valid or launchable. `Class-Path`, manifest per-entry sections, bytecode and custom launchers are not evaluated.

Use two local regular UTF-8 files up to 256 KiB each, with at most 512 main header lines, 8,192 inventory members and 64 JSON levels; symlink inputs and duplicate JSON keys are rejected. Exit **0**: root class listed; **1**: missing, mismatched or unconfirmed evidence; **2**: malformed input. Reports contain only fixed codes and numbered lines/member indexes. No archives, member files, JVM, external paths or network are opened or invoked.
