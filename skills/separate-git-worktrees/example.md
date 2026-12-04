# Two tasks in a disposable local repository

The example creates a fresh temporary repository with one fake baseline commit, and two new linked worktrees. It uses no real checkout, remote, hooks, or push.

| Worktree | Branch | Local state | Decision |
| --- | --- | --- | --- |
| preview-wording | toy-preview | Untracked toy scratch note | Keep; not a cleanup candidate |
| print-layout | toy-print | Clean; no private files in the fixture | Eligible for normal removal |

After writing an untracked scratch note in the preview directory, verify it is absent from the print directory. Remove only the clean print worktree with normal Git removal, and verify Git still lists the preview worktree and retains the print branch. The test harness then removes its own known scratch note and closes the isolated preview fixture normally; this does not imply that someone else's untracked changes can be discarded.

From the repository root run `node --test skills/separate-git-worktrees/worktree.test.mjs`. Requires Node and the already-installed Git executable. The test does not change any existing repository.
