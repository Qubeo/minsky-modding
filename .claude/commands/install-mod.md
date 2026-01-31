---
description: Install a mod into Minsky
---

Install a mod:

1. Ask for mod path (or use provided argument)
2. Validate path exists and has required files (package.json, manifest.json)
3. Run: `bun tools/install-mod.js <path>`
4. If patching needed, ask to confirm or use --patch flag
5. Report installation results
6. Remind to restart Minsky GUI to see changes

Usage: `/install-mod /path/to/mod` or `/install-mod --patch /path/to/mod`
