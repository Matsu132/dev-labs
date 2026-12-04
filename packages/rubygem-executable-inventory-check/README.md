# RubyGem executable inventory check

Compare a saved synthetic projection of RubyGem `executables` and `bindir` with a saved artifact file list. The [RubyGems specification reference](https://guides.rubygems.org/specification-reference/#executables) defines executables as names, not paths. The [reference default](https://github.com/ruby/rubygems/blob/master/lib/rubygems/specification.rb) is `bin`; a custom gem may explicitly choose `exe` or another directory.

```sh
node packages/rubygem-executable-inventory-check/cli.mjs packages/rubygem-executable-inventory-check/examples/executables.json packages/rubygem-executable-inventory-check/examples/members.json
```

Supply the local JSON profile `{"bindir":"exe","executables":["sample-cli"]}` and a JSON member array such as `[{"path":"exe/sample-cli","kind":"file"}]`. Omit `bindir` for the RubyGems default; an explicit `.` means the gem root in this profile. Other directories and member paths use bounded literal relative slash paths. Executable names use an ASCII basename subset and are matched case-sensitively. Neither directories nor symlinks count as files. Missing or duplicate declarations and inventory members receive separate codes. An explicitly empty executable list returns `not-applicable`.

Files must be regular UTF-8 JSON up to 256 KiB each, up to 512 executable declarations and 8,192 members; duplicate JSON keys and symlink inputs are rejected. Output has fixed codes and zero-based indexes. Exit **0**: matched or not applicable; **1**: findings; **2**: invalid or unsupported input. This does not evaluate gemspecs, open .gem archives or listed members, test executable modes or Ruby code, install gems, execute commands, or use a network.
