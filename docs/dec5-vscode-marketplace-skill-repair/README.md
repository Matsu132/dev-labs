# Check a saved VS Code Marketplace skill repair

[VS Code's Marketplace guide](https://code.visualstudio.com/docs/agent-customization/agent-skills#_install-a-skill-from-the-customization-marketplace) says Repair restores missing packaged files without resetting edited or added files. A same-name skill at a different location is a separate installation.

Compare one complete snapshot before and after by installation location ID, then by relative file name. An opaque synthetic content label represents identical content; the example doesn't hash or read any actual files. It checks missing packaged files on the target, preserved target files, and unchanged other installations. If either snapshot is partial, return unknown rather than claiming that anything was absent or unchanged. This is an offline example, not a VS Code integration.

`node --test docs/dec5-vscode-marketplace-skill-repair/check.test.mjs`
