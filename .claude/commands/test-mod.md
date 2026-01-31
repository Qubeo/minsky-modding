---
description: Test mod installation and structure
---

Test a mod's structure and installation:

1. Ask for mod ID or path
2. Check mod structure:
   - package.json exists and valid
   - manifest.json exists and valid
   - Required directories (src/) present
   - index.ts exports frontend only
3. Validate against manifest.schema.json
4. Check if mod is installed in ../minsky/gui-js/libs/mods/
5. Report findings and suggest fixes if issues found

This is a dry-run check, doesn't actually install.
