---
name: design-github-issue-forms
description: Draft focused GitHub Issue forms for an owned repository. Separate ordinary software defects from feature requests, choose necessary fields and clear options, and review privacy and submission friction without posting.
---

# Design focused issue forms

1. Identify what maintainers do differently for each request type. Split genuinely different workflows, such as a visual defect and a feature request. Do not ask the requester to diagnose a cause or commit to an implementation.
2. Keep the minimum necessary information mandatory. For a defect, ask for the expected and observed behavior with steps using toy data. For a request, ask about the user goal and desired outcome. Use a small dropdown if a category helps route the issue; offer an “Other or not sure” choice.
3. Make contextual details optional when their absence should not block intake. Ask for synthetic examples. Tell people both at the top of the form and next to free-text inputs that may invite sensitive data not to include personal information, credentials, private URLs, or logs from a real service.
4. Validate the draft against [GitHub's issue form syntax](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/syntax-for-issue-forms). Check that entry IDs are unique within each form, required flags are intentional, and dropdown choices cover uncertainty. Walk through one minimal submission and one richer synthetic submission for each form. Check that empty required fields are caught and that leaving optional fields empty is acceptable.
5. Return the proposed form drafts and validation evidence. Do not install templates, change repository settings, or publish a submission while following this runbook.

See the [toy label project examples](example.md).
