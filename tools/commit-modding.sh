#!/bin/bash
# Commit the modding infrastructure to minsky-new

cd /home/qubeo/prog/minsky-new

echo "Adding modding infrastructure files..."

# Tools and documentation
git add modding/

# ModRegistry and integration
git add gui-js/libs/shared/src/lib/modding/ModRegistry.ts
git add gui-js/libs/shared/src/lib/modding/index.ts

# Integration hooks
git add gui-js/apps/minsky-electron/src/app/events/electron.events.ts
git add gui-js/apps/minsky-electron/src/app/managers/ApplicationMenuManager.ts
git add gui-js/apps/minsky-electron/src/app/managers/CommandsManager.ts
git add gui-js/libs/menu/src/lib/simulation/simulation-routing.module.ts
git add gui-js/libs/shared/src/index.ts

# TypeScript configuration
git add gui-js/tsconfig.base.json
git add gui-js/apps/minsky-web/tsconfig.app.json
git add gui-js/apps/minsky-electron/tsconfig.app.json
git add gui-js/libs/shared/tsconfig.lib.json

# Updated .gitignore
git add .gitignore

echo ""
echo "Files staged. Review with: git status"
echo ""
echo "To commit:"
echo "  git commit -m \"feat: Add modding system infrastructure"
echo ""
echo "- Add mod installer, uninstaller, and config generator tools"
echo "- Add ModRegistry for runtime mod access"
echo "- Integrate mod menus, routes, and IPC handlers"
echo "- Update tsconfig for mod path resolution
- Add comprehensive documentation (ARCHITECTURE, MANIFEST, PACKAGING, MIGRATION, QUICKSTART)
- Configure .gitignore to exclude installed mods and generated files\""
