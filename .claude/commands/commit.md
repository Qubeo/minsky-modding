---
description: Verify, commit and push changes
---

Complete commit workflow:

1. Run /verify to ensure all checks pass
2. Review git status and diff
3. Stage relevant files
4. Create a conventional commit message:
   - Format: `type(scope): description`
   - Types: feat, fix, refactor, docs, test, chore
   - Keep under 72 characters
   - Be specific about what changed and why
5. Push to origin

IMPORTANT: Only commit if verification passes.
