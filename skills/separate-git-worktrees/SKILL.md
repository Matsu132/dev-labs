---
name: separate-git-worktrees
description: Organize parallel Git work using separate worktrees in an owned repository, verify each branch and working directory, and avoid removing a worktree with uncommitted changes. Rehearse only with a disposable local repository.
---

# Separate parallel Git worktrees

1. Identify the repository, known starting commit, and intended branches. Verify which worktrees are already associated with the repository using `git worktree list --porcelain`. Check which paths other people or jobs may be using; do not move or modify their worktrees.
2. Use one clearly named directory and branch per authorized task. Linked worktrees share the Git repository and refs, but keep separate files, indexes, and HEADs. Git normally prevents checking out a branch already checked out in another worktree. Do not bypass that protection.
3. Check the path and branch explicitly before each change. Use `git -C <worktree> status --short --untracked-files=all` and `git -C <worktree> branch --show-current`; never infer the active branch just from a directory name. A clean tree can still contain commits that need to be retained, so record which branch owns the work.
4. For cleanup, inspect staged, unstaged, and untracked work. Inspect ignored files separately if the directory may contain local state. Leave a worktree with uncommitted work, needed local files, or uncertain ownership untouched. Use normal `git worktree remove` only for an approved, disposable, clean path, then verify the branch still exists if it is meant to be kept. Do not use force or recursive directory deletion to bypass Git's checks.
5. Report the task-to-directory mapping and any worktree left pending, with its branch and reason. Do not push or delete a branch as part of this workflow.

See the [disposable example](example.md) and [official Git worktree documentation](https://git-scm.com/docs/git-worktree).
