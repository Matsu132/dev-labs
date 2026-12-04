# .NET tool documentation parity check

Compare a saved synthetic projection of .NET tool names against the names documented for installation and launch. [Microsoft's tool guide](https://learn.microsoft.com/en-us/dotnet/core/tools/global-tools-how-to-create) distinguishes the install package from `ToolCommandName`, and describes the assembly name as the launch default only when `ToolCommandName` is absent.

```sh
node packages/dotnet-tool-doc-parity-check/cli.mjs packages/dotnet-tool-doc-parity-check/examples/metadata.json packages/dotnet-tool-doc-parity-check/examples/docs.json
```

Use two JSON files. The metadata projection may contain `packageId`, `toolCommandName` and `assemblyName`, each with `{"state":"present","value":"…"}`, `{"state":"absent"}`, or `{"state":"unknown"}`. An omitted field means **unknown**, not absent. The documentation projection supplies the separately documented `installPackageId` and `launchCommand`. A documented name that is omitted is reported missing.

The launch default requires confirmed absence of the explicit command **and** a confirmed assembly name; the tool never infers a project filename or applies MSBuild defaults. Package IDs compare case-insensitively following the [NuGet package metadata reference](https://learn.microsoft.com/en-us/nuget/reference/nuspec#id); launch command parity is literal and case-sensitive, not a claim about different OS shell rules. The supported strings are bounded ASCII identifier literals, not commands or paths.

Inputs are regular local UTF-8 JSON files at most 64 KiB each and 64 nesting levels; symlink inputs and duplicate properties are rejected. Exit **0**: matched; **1**: missing, different or unconfirmed evidence; **2**: malformed or unsupported input. Only fixed codes and the evidence source are printed. This validates the supplied names only, not installation or runtime behavior; no XML, external resolution, project evaluation, NuGet package, package execution, or network is used.
