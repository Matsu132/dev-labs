---
name: diataxis-docs-split
description: Split mixed project documentation into a learning tutorial, task-oriented how-to, factual reference, and explanation. Use when a long README hides answers for readers with different goals, and verify canonical facts and links after moving content.
---

# Split mixed documentation by reader need

1. Inventory headings and passages in the existing document. Record the reader's likely question, intended result, prerequisites, and any facts that might be duplicated. Avoid rewriting before you can trace where each useful passage will go.
2. Sort by purpose, not by format. A **tutorial** is a guided learning exercise with a known outcome. A **how-to guide** solves a real task for someone who can already use the tool. **Reference** gives precise facts, such as options, inputs, and defaults, for lookup. **Explanation** explains why the design behaves this way and the trade-offs involved.
3. Split only where mixing needs causes friction. Start with one mixed section if that is sufficient; do not create empty pages to fill all four categories. Keep a small README navigation section with descriptive links. Preserve relevant old entry points or note intentional moves.
4. Give each fact one canonical home. Put supported values and defaults in reference and link back from procedures. Explicit choices in a walkthrough are useful; copied defaults are not. Keep rationale in explanation rather than scattering it across instructions.
5. Compare old and new content. Map each original passage to its new owner, confirm changed statements against their source, follow local links (and any moved anchors), and check that every destination can return to the index. If documentation has a local link checker, use it. Report gaps instead of silently dropping content.

See the toy [mixed README](examples/before.md) and [split documentation index](examples/after.md). For the model and its distinctions, see [Diátaxis](https://diataxis.fr/).
