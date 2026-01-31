---
description: Self-review checklist before merging
---

Self-review checklist:

**Code Quality**
- [ ] No commented-out code
- [ ] No debug logs or console statements
- [ ] Error handling in place
- [ ] Variable names are clear

**Files**
- [ ] No sensitive data (API keys, tokens)
- [ ] No large files or binaries
- [ ] .gitignore covers generated files

**Documentation**
- [ ] CLAUDE.md updated if architecture changed
- [ ] Comments explain "why" not "what"
- [ ] Gotchas documented if encountered

**Testing**
- [ ] /verify passes
- [ ] Manual testing completed
- [ ] Edge cases considered

**Commit History**
- [ ] Conventional commit format
- [ ] Commits are logical units
- [ ] No merge commits (rebase if needed)

Report which items fail, if any.
