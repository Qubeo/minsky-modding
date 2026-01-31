---
description: Generate tests for specified tool
---

Generate tests for a tool file:

1. Read the specified tool file (e.g., tools/install-mod.js)
2. Identify key functions and their behavior
3. Create test file in tests/ with same base name
4. Generate smoke tests covering:
   - Happy path (basic functionality)
   - Error cases (missing files, invalid input)
   - Edge cases (unusual but valid input)
5. Use Node.js built-in assert module (no external dependencies)

Keep tests simple and focused on critical functionality.
