---
description: Create a pull request
---

Create a pull request workflow:

1. Ensure current branch is pushed
2. Review commits since branching from main
3. Generate PR description from commits
4. Use `gh pr create` with:
   - Title: Brief summary of changes
   - Body: Detailed description with:
     - What changed
     - Why it changed
     - Testing done
5. Output the PR URL

Note: For trunk-based development, PRs are optional. Use for risky or exploratory work only.
